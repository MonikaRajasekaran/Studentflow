import { adminAuth, adminDb } from "@/library/firebaseAdmin";
import { protectedApiRoute, handleApiSuccess, validateRequestBody } from "@/utils/apiValidation";
import admin from "firebase-admin";

export async function POST(req) {
    return protectedApiRoute(req, async (req, { userData }) => {
        const body = await validateRequestBody(req, { uid: 'required' });
        const { uid } = body;

        // 1. Fetch user document from Firestore to verify existence and check role/orgId
        const userRef = adminDb.collection("users").doc(uid);
        const userSnap = await userRef.get();
        if (!userSnap.exists) {
            throw { status: 404, message: "User not found" };
        }

        const targetUserData = userSnap.data();
        const { orgId, role, isDeleted } = targetUserData;

        // 2. Security checks
        if (userData.role === 'ADMIN' && orgId !== userData.orgId) {
            throw { status: 403, message: "Access Denied: Organization Mismatch" };
        }

        // 3. Delete from Firebase Auth
        try {
            await adminAuth.deleteUser(uid);
        } catch (error) {
            // Proceed if the user does not exist in Auth (already deleted or never created)
            if (error.code !== 'auth/user-not-found') {
                throw error;
            }
        }

        // 4. Firestore transactional delete & update stats & write audit log
        await adminDb.runTransaction(async (transaction) => {
            const statsRef = adminDb.collection("orgAnalytics").doc(orgId);
            const auditRef = adminDb.collection("auditLogs").doc();

            // Decrement stats counter if not already soft-deleted
            const counterKey = role === 'STUDENT' ? 'students' : (role === 'FACULTY' ? 'faculty' : null);
            if (counterKey && !isDeleted) {
                transaction.set(statsRef, {
                    [counterKey]: admin.firestore.FieldValue.increment(-1),
                    lastUpdated: admin.firestore.FieldValue.serverTimestamp()
                }, { merge: true });
            }

            // Create Audit Log
            transaction.set(auditRef, {
                action: "USER_DELETE",
                targetId: uid,
                performedBy: userData.uid,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                details: { role, email: targetUserData.email || "", name: targetUserData.name || "" },
                orgId
            });

            // Delete User Doc
            transaction.delete(userRef);
        });

        // 5. Clean up associated faculty mapping records in facultyMap
        const mappingsQuery = await adminDb.collection("facultyMap").where("facultyId", "==", uid).get();
        if (!mappingsQuery.empty) {
            const batch = adminDb.batch();
            mappingsQuery.forEach(doc => {
                batch.delete(doc.ref);
            });
            await batch.commit();
        }

        return handleApiSuccess({ success: true });
    }, ["ADMIN", "SUPERADMIN"]);
}
