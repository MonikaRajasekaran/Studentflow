import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/library/firebase";

/**
 * Fetch users by role and optionally by class
 */
export async function getUsersByRole(orgId, role, classId = null) {
    if (!orgId) return [];
    
    let q = query(
        collection(db, "users"),
        where("orgId", "==", orgId),
        where("role", "==", role)
    );

    if (classId) {
        q = query(q, where("classId", "==", classId));
    }

    const snap = await getDocs(q);
    return snap.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(user => user.isDeleted !== true);
}