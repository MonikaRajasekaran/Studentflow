import { doc, updateDoc, increment, getDoc, setDoc, collection, query, where, getCountFromServer } from "firebase/firestore";
import { db } from "@/library/firebase";

/**
 * Updates organizational statistics using Firestore atomic increments.
 * This prevents overfetching entire collections on the dashboard.
 */
export async function updateOrgStats(orgId, increments) {
    if (!orgId) return;

    const statsRef = doc(db, "orgAnalytics", orgId);
    
    try {
        await updateDoc(statsRef, increments);
    } catch (error) {
        // If document doesn't exist, initialize it
        if (error.code === 'not-found') {
            await setDoc(statsRef, {
                students: 0,
                faculty: 0,
                classes: 0,
                subjects: 0,
                ...increments,
                lastUpdated: new Date()
            });
        }
    }
}

/**
 * Performs a deep-count of all institutional entities to restore analytics sync.
 * Used as a fallback when aggregated counters are zero or missing.
 */
export async function recalculateOrgStats(orgId) {
    if (!orgId) return { students: 0, faculty: 0, classes: 0, subjects: 0 };

    try {
        const [studentSnap, facultySnap, classSnap, subjectSnap] = await Promise.all([
            getCountFromServer(query(collection(db, "users"), where("orgId", "==", orgId), where("role", "==", "STUDENT"), where("isDeleted", "==", false))),
            getCountFromServer(query(collection(db, "users"), where("orgId", "==", orgId), where("role", "==", "FACULTY"), where("isDeleted", "==", false))),
            getCountFromServer(query(collection(db, "classes"), where("orgId", "==", orgId))),
            getCountFromServer(query(collection(db, "subjects"), where("orgId", "==", orgId)))
        ]);

        const stats = {
            students: studentSnap.data().count,
            faculty: facultySnap.data().count,
            classes: classSnap.data().count,
            subjects: subjectSnap.data().count,
            lastUpdated: new Date()
        };

        // Persist the recalculated stats
        await setDoc(doc(db, "orgAnalytics", orgId), stats, { merge: true });
        return stats;
    } catch (error) {
        console.error("Stats Recalculation Failed:", error);
        return { students: 0, faculty: 0, classes: 0, subjects: 0 };
    }
}

/**
 * Retrieves pre-aggregated statistics for the dashboard.
 */
export async function getAggregatedStats(orgId) {
    if (!orgId) return { students: 0, faculty: 0, classes: 0, subjects: 0 };

    const statsRef = doc(db, "orgAnalytics", orgId);
    const snap = await getDoc(statsRef);
    
    if (snap.exists()) {
        const data = snap.data();
        // Self-heal if the record is suspiciously empty or has negative invalid values
        if ((data.students === 0 && data.faculty === 0) || data.classes < 0 || data.subjects < 0 || data.students < 0 || data.faculty < 0) {
            return await recalculateOrgStats(orgId);
        }
        return data;
    }
    
    // Initial sync
    return await recalculateOrgStats(orgId);
}
