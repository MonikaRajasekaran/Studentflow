import { collection, addDoc, getDocs, query, where, doc, getDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "@/library/firebase";

export async function addDepartment(data) {
    if (!data.orgId) throw new Error("OrgId is required");
    return await addDoc(collection(db, "departments"), data);
}

export async function getDepartments(orgId) {
    if (!orgId) return [];
    const q = query(collection(db, "departments"), where("orgId", "==", orgId));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getDepartmentById(id) {
    const docRef = doc(db, "departments", id);
    const snap = await getDoc(docRef);
    if (snap.exists()) return { id: snap.id, ...snap.data() };
    return null;
}

export async function updateDepartment(id, data) {
    const docRef = doc(db, "departments", id);
    await updateDoc(docRef, data);
}

export async function deleteDepartment(id) {
    const docRef = doc(db, "departments", id);
    await deleteDoc(docRef);
}
