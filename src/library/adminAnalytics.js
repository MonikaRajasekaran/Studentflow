import { adminDb } from "./firebaseAdmin";
import admin from "firebase-admin";

/**
 * Server-side organizational statistics update.
 * Used in API routes where administrative actions occur.
 */
export async function adminUpdateOrgStats(orgId, increments) {
    if (!orgId) return;

    const statsRef = adminDb.collection("orgAnalytics").doc(orgId);
    
    try {
        await statsRef.update(increments);
    } catch (error) {
        if (error.code === 5 || error.message.includes('NOT_FOUND')) {
            await statsRef.set({
                students: 0,
                faculty: 0,
                classes: 0,
                subjects: 0,
                ...increments,
                lastUpdated: admin.firestore.FieldValue.serverTimestamp()
            });
        }
    }
}
