import { adminAuth, adminDb } from "@/library/firebaseAdmin";
import { protectedApiRoute, handleApiSuccess, validateRequestBody } from "@/utils/apiValidation";
import { adminUpdateOrgStats } from "@/library/adminAnalytics";

export async function POST(req) {
    return protectedApiRoute(req, async (req, { userData }) => {
        const body = await validateRequestBody(req, { uid: 'required' });
        const { uid, password, name, ...otherData } = body;

        const updatePayload = {};
        if (password) updatePayload.password = password;
        if (name) updatePayload.displayName = name;

        // 1. Update Auth if needed
        if (Object.keys(updatePayload).length > 0) {
            await adminAuth.updateUser(uid, updatePayload);
        }

        // 2. Fetch existing user document to check role and resolve class
        const userRef = adminDb.collection("users").doc(uid);
        const userSnap = await userRef.get();
        if (!userSnap.exists) {
            throw { status: 404, message: "User not found" };
        }

        const { role: _r, orgId: _o, ...safeData } = otherData;
        const existingData = userSnap.data();
        const mergedData = { ...existingData, ...safeData };

        let resolvedClassId = safeData.classId || existingData.classId || "";

        if (mergedData.role === "STUDENT" && mergedData.batchId && mergedData.currentSemester) {
            const section = mergedData.section || "A";
            const currentSemester = Number(mergedData.currentSemester);

            // Check if existing classId matches the new state
            let classMatches = false;
            if (resolvedClassId) {
                const cSnap = await adminDb.collection("classes").doc(resolvedClassId).get();
                if (cSnap.exists) {
                    const cData = cSnap.data();
                    if (Number(cData.semester) === currentSemester && cData.section === section) {
                        classMatches = true;
                    }
                }
            }

            if (!classMatches) {
                const orgId = mergedData.orgId || userData.orgId;
                const classQuery = await adminDb.collection("classes")
                    .where("orgId", "==", orgId)
                    .where("batchId", "==", mergedData.batchId)
                    .where("semester", "==", currentSemester)
                    .where("section", "==", section)
                    .limit(1).get();

                if (!classQuery.empty) {
                    resolvedClassId = classQuery.docs[0].id;
                } else {
                    let courseName = mergedData.courseName;
                    if (!courseName && mergedData.courseId) {
                        const cSnap = await adminDb.collection("courses").doc(mergedData.courseId).get();
                        if (cSnap.exists) courseName = cSnap.data().name;
                    }
                    if (!courseName && mergedData.batchId) {
                        const bSnap = await adminDb.collection("batches").doc(mergedData.batchId).get();
                        if (bSnap.exists) courseName = bSnap.data().courseName;
                    }

                    const newClassRef = adminDb.collection("classes").doc();
                    await newClassRef.set({
                        orgId,
                        batchId: mergedData.batchId,
                        name: `${courseName || "Program"} - Sem ${currentSemester} (Sec ${section})`,
                        section,
                        year: Math.ceil(currentSemester / 2),
                        semester: currentSemester,
                        courseId: mergedData.courseId || "",
                        courseName: courseName || "Program",
                        createdAt: new Date()
                    });
                    resolvedClassId = newClassRef.id;
                    
                    await adminUpdateOrgStats(orgId, { classes: admin.firestore.FieldValue.increment(1) });
                }
            }
        }

        // 3. Update Firestore
        await userRef.update({
            ...safeData,
            ...(mergedData.role === "STUDENT" && { classId: resolvedClassId }),
            ...(name && { name }),
            updatedAt: new Date()
        });

        return handleApiSuccess({ success: true });
    }, "ADMIN");
}
