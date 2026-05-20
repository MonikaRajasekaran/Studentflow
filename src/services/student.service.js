import { collection, getDocs, query, where, doc, getDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "@/library/firebase";

export async function getStudents(orgId, filters = {}) {
    if (!orgId) return [];
    let q = query(
        collection(db, "users"), 
        where("orgId", "==", orgId), 
        where("role", "==", "STUDENT")
    );

    if (filters.classId) q = query(q, where("classId", "==", filters.classId));
    if (filters.batchId) q = query(q, where("batchId", "==", filters.batchId));

    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getStudentById(id) {
    const docRef = doc(db, "users", id);
    const snap = await getDoc(docRef);
    if (snap.exists()) return { id: snap.id, ...snap.data() };
    return null;
}

export async function updateStudent(id, data) {
    const docRef = doc(db, "users", id);
    await updateDoc(docRef, data);
}

export async function deleteStudent(id) {
    const docRef = doc(db, "users", id);
    const snap = await getDoc(docRef);
    if (!snap.exists() || snap.data().isDeleted) return;
    
    await updateDoc(docRef, { isDeleted: true });
    
    const { updateOrgStats } = await import("./analytics.service");
    const { increment } = await import("firebase/firestore");
    await updateOrgStats(snap.data().orgId, { students: increment(-1) });
}
