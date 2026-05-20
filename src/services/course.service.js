import { collection, addDoc, getDocs, query, where, doc, getDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "@/library/firebase";

export async function addCourse(data) {
    if (!data.orgId) throw new Error("OrgId is required");
    return await addDoc(collection(db, "courses"), data);
}

export async function getCourses(orgId) {
    if (!orgId) return [];
    const q = query(collection(db, "courses"), where("orgId", "==", orgId));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getCourseById(id) {
    const docRef = doc(db, "courses", id);
    const snap = await getDoc(docRef);
    if (snap.exists()) return { id: snap.id, ...snap.data() };
    return null;
}
export async function deleteCourse(id) {
    const docRef = doc(db, "courses", id);
    await deleteDoc(docRef);
}

export async function updateCourse(id, data) {
    const docRef = doc(db, "courses", id);
    await updateDoc(docRef, data);
}
