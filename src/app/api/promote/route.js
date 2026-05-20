import { NextResponse } from "next/server";
import { adminDb } from "@/library/firebaseAdmin";

export async function POST(request) {
    try {
        const body = await request.json();
        const { orgId, batchYear, targetYear, targetSemInYear } = body;

        if (!orgId) {
            return NextResponse.json({ success: false, message: "Organization ID is required." }, { status: 400 });
        }

        // --- Concurrency Lock ---
        const specificLockRef = adminDb.collection("organizations").doc(orgId).collection("settings").doc("promotionLock");
        const lockSnap = await specificLockRef.get();
        if (lockSnap.exists && lockSnap.data().locked === true) {
            const startedAt = lockSnap.data().startedAt?.toDate();
            if (new Date() - startedAt < 300000) {
                return NextResponse.json({ success: false, message: "Promotion already in progress." }, { status: 409 });
            }
        }
        await specificLockRef.set({ locked: true, startedAt: new Date() });

        try {
            const settingsRef = adminDb.collection("organizations").doc(orgId).collection("settings").doc("academic");
            const settingsSnap = await settingsRef.get();
            let settings = { academicYear: new Date().getFullYear(), semesterInYear: 1, currentSemester: 1, promotionCompleted: false };
            if (settingsSnap.exists) {
                settings = { ...settings, ...settingsSnap.data() };
            }

            const finalYear = Number(targetYear || settings.academicYear);
            const finalSemPhase = Number(targetSemInYear || settings.semesterInYear);
            
            let studentsQuery = adminDb.collection("users")
                .where("orgId", "==", orgId)
                .where("role", "==", "STUDENT");

            if (batchYear) {
                studentsQuery = studentsQuery.where("admissionYear", "==", String(batchYear));
            }

            const studentsSnap = await studentsQuery.get();
            const docs = studentsSnap.docs;

            let updatedCount = 0;
            let completedCount = 0;
            const affectedBatchIds = new Set();
            const classCache = {};

            // --- Chunked Batching for Students ---
            const CHUNK_SIZE = 450;
            for (let i = 0; i < docs.length; i += CHUNK_SIZE) {
                const chunk = docs.slice(i, i + CHUNK_SIZE);
                const batch = adminDb.batch();

                for (const doc of chunk) {
                    const data = doc.data();
                    if (data.isDeleted || data.status === "completed") continue;

                    const startYear = Number(data.admissionYear || data.startYear);
                    if (!startYear || finalYear < startYear) continue;

                    // Formula 1: currentYear = (academicYear - batchStartYear) + 1
                    // Issue 1 Fix: Math.max(1, ...)
                    const nextYear = Math.max(1, (finalYear - startYear) + 1);
                    
                    // Formula 2: currentSemester = ((currentYear - 1) * 2) + finalSemPhase
                    const nextSem = ((nextYear - 1) * 2) + finalSemPhase;
                    const durationYears = data.durationYears || (data.totalSemesters ? Math.ceil(data.totalSemesters / 2) : 3);
                    const cappedYear = Math.min(nextYear, durationYears);
                    const maxSem = data.totalSemesters || (durationYears * 2);
                    const isGraduating = nextSem > maxSem;

                    if (data.batchId) affectedBatchIds.add(data.batchId);

                    if (isGraduating) {
                        batch.update(doc.ref, {
                            status: "completed",
                            currentYear: cappedYear,
                            currentSemester: nextSem,
                            updatedAt: new Date()
                        });
                        completedCount++;
                    } else {
                        const section = data.section || "A";
                        const cacheKey = `${data.batchId}_${nextSem}_${section}`;
                        let newClassId = data.classId;

                        if (classCache[cacheKey]) {
                            newClassId = classCache[cacheKey];
                        } else {
                            const classQuery = await adminDb.collection("classes")
                                .where("orgId", "==", orgId)
                                .where("batchId", "==", data.batchId)
                                .where("semester", "==", nextSem)
                                .where("section", "==", section)
                                .limit(1).get();

                            if (!classQuery.empty) {
                                newClassId = classQuery.docs[0].id;
                                classCache[cacheKey] = newClassId;
                            } else {
                                const newClassRef = adminDb.collection("classes").doc();
                                await newClassRef.set({
                                    orgId,
                                    batchId: data.batchId,
                                    name: `${data.courseName || "Program"} - Sem ${nextSem} (Sec ${section})`,
                                    section,
                                    year: Math.ceil(nextSem / 2),
                                    semester: nextSem,
                                    courseId: data.courseId,
                                    courseName: data.courseName || "Program",
                                    createdAt: new Date()
                                });
                                newClassId = newClassRef.id;
                                classCache[cacheKey] = newClassId;
                            }
                        }

                        batch.update(doc.ref, {
                            currentSemester: nextSem,
                            currentYear: cappedYear,
                            classId: newClassId,
                            updatedAt: new Date()
                        });
                        updatedCount++;
                    }
                }
                await batch.commit();
            }

            // --- Issue 5: Update Batch Documents ---
            if (affectedBatchIds.size > 0) {
                const batchChunk = Array.from(affectedBatchIds);
                const batchCommit = adminDb.batch();
                
                for (const bId of batchChunk) {
                    const bRef = adminDb.collection("batches").doc(bId);
                    const bSnap = await bRef.get();
                    if (bSnap.exists) {
                        const bData = bSnap.data();
                        const bStartYear = Number(bData.startYear);
                        if (bStartYear) {
                            const bNextYear = Math.max(1, (finalYear - bStartYear) + 1);
                            const bNextSem = ((bNextYear - 1) * 2) + finalSemPhase;
                            const bDur = bData.durationYears || 3;
                            
                            batchCommit.update(bRef, {
                                currentYear: Math.min(bNextYear, bDur),
                                currentSemester: bNextSem,
                                updatedAt: new Date()
                            });
                        }
                    }
                }
                await batchCommit.commit();
            }

            // --- Issue 1: Final Settings Sync (Separate Batch) ---
            await settingsRef.set({
                academicYear: finalYear,
                semesterInYear: finalSemPhase,
                promotionCompleted: false,
                updatedAt: new Date()
            }, { merge: true });

            // --- Audit Log ---
            await adminDb.collection("organizations").doc(orgId).collection("auditLogs").add({
                type: "PROMOTION_EXECUTED",
                batchYear: batchYear || "ALL",
                targetYear: finalYear,
                targetPhase: finalSemPhase,
                promoted: updatedCount,
                completed: completedCount,
                batchesAffected: affectedBatchIds.size,
                timestamp: new Date()
            });

            return NextResponse.json({
                success: true,
                data: { promoted: updatedCount, completed: completedCount }
            });

        } finally {
            await specificLockRef.delete();
        }
    } catch (error) {
        console.error("Promotion Error:", error);
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}
