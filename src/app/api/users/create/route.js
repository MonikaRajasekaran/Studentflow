import { adminAuth, adminDb } from "@/library/firebaseAdmin";
import { protectedApiRoute, handleApiSuccess, validateRequestBody } from "@/utils/apiValidation";
import { adminUpdateOrgStats } from "@/library/adminAnalytics";
import admin from "firebase-admin";

export async function POST(req) {
    return protectedApiRoute(req, async (req, { userData }) => {
        const body = await validateRequestBody(req, {
            name: 'required',
            email: 'required',
            password: 'required',
            role: 'required',
            orgId: 'required'
        });

        const { name, email, password, role, orgId } = body;

        // Security check
        if (userData.role === 'ADMIN' && orgId !== userData.orgId) {
            throw { status: 403, message: "Access Denied: Organization Mismatch" };
        }

        let resolvedClassId = body.classId || "";
        if (role === "STUDENT" && body.batchId && body.currentSemester) {
            const section = body.section || "A";
            const currentSemester = Number(body.currentSemester);

            const classQuery = await adminDb.collection("classes")
                .where("orgId", "==", orgId)
                .where("batchId", "==", body.batchId)
                .where("semester", "==", currentSemester)
                .where("section", "==", section)
                .limit(1).get();

            if (!classQuery.empty) {
                resolvedClassId = classQuery.docs[0].id;
            } else {
                let courseName = body.courseName;
                if (!courseName && body.courseId) {
                    const cSnap = await adminDb.collection("courses").doc(body.courseId).get();
                    if (cSnap.exists) courseName = cSnap.data().name;
                }
                if (!courseName && body.batchId) {
                    const bSnap = await adminDb.collection("batches").doc(body.batchId).get();
                    if (bSnap.exists) courseName = bSnap.data().courseName;
                }

                // Deterministic ID: prevents duplicate classes from parallel bulk-upload race conditions
                const deterministicId = `${body.batchId}_sem${currentSemester}_${section}`;
                const newClassRef = adminDb.collection("classes").doc(deterministicId);
                
                const classSnap = await newClassRef.get();
                if (!classSnap.exists) {
                    await adminUpdateOrgStats(orgId, { classes: admin.firestore.FieldValue.increment(1) });
                }

                await newClassRef.set({
                    orgId,
                    batchId: body.batchId,
                    name: `${courseName || "Program"} - Sem ${currentSemester} (Sec ${section})`,
                    section,
                    year: Math.ceil(currentSemester / 2),
                    semester: currentSemester,
                    courseId: body.courseId || "",
                    courseName: courseName || "Program",
                    createdAt: new Date()
                }, { merge: true }); // merge:true makes it safe to call multiple times
                resolvedClassId = deterministicId;
            }
        }

        // 1. Create Auth User (Cannot be in transaction)
        const user = await adminAuth.createUser({
            email,
            password,
            displayName: name
        });

        try {
            // 2. Set Custom Claims
            await adminAuth.setCustomUserClaims(user.uid, { role, orgId });

            // 3. Transactional Write for Data Consistency (Issue 31)
            await adminDb.runTransaction(async (transaction) => {
                const userRef = adminDb.collection("users").doc(user.uid);
                const statsRef = adminDb.collection("orgAnalytics").doc(orgId);
                const auditRef = adminDb.collection("auditLogs").doc();

                const { password: _p, ...safeData } = body;
                
                // Set User Doc
                transaction.set(userRef, {
                    uid: user.uid,
                    ...safeData,
                    classId: resolvedClassId,
                    isDeleted: false,
                    createdAt: admin.firestore.FieldValue.serverTimestamp()
                });

                // Update Stats (Issue 1)
                const counterKey = role === 'STUDENT' ? 'students' : (role === 'FACULTY' ? 'faculty' : null);
                if (counterKey) {
                    transaction.set(statsRef, {
                        [counterKey]: admin.firestore.FieldValue.increment(1),
                        lastUpdated: admin.firestore.FieldValue.serverTimestamp()
                    }, { merge: true });
                }

                // Create Audit Log (Issue 29)
                transaction.set(auditRef, {
                    action: "USER_CREATE",
                    targetId: user.uid,
                    performedBy: userData.uid,
                    timestamp: admin.firestore.FieldValue.serverTimestamp(),
                    details: { role, email, name },
                    orgId
                });
            });

            return handleApiSuccess({ success: true, uid: user.uid });
        } catch (error) {
            // Rollback Auth if Firestore fails (Manual rollback for Auth)
            await adminAuth.deleteUser(user.uid);
            throw error;
        }
    }, ["ADMIN", "SUPERADMIN"]);
}