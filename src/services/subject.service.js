import { collection, addDoc, getDocs, query, where, doc, getDoc, updateDoc, deleteDoc, increment } from "firebase/firestore";
import { db } from "@/library/firebase";
import { updateOrgStats } from "./analytics.service";

export async function addSubject(data) {
    if (!data.orgId) throw new Error("OrgId is required");
    const docRef = await addDoc(collection(db, "subjects"), data);
    await updateOrgStats(data.orgId, { subjects: increment(1) });
    return docRef;
}

export async function getSubjects(orgId, filters = {}) {
    if (!orgId) return [];
    let q = query(collection(db, "subjects"), where("orgId", "==", orgId));
    
    if (filters.courseId) q = query(q, where("courseId", "==", filters.courseId));
    if (filters.semester) q = query(q, where("semester", "==", Number(filters.semester)));

    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getSubjectById(id) {
    const docRef = doc(db, "subjects", id);
    const snap = await getDoc(docRef);
    if (snap.exists()) return { id: snap.id, ...snap.data() };
    return null;
}

export async function getSubjectsByIds(orgId, ids) {
    if (!orgId || !ids || ids.length === 0) return [];
    const chunks = [];
    for (let i = 0; i < ids.length; i += 30) chunks.push(ids.slice(i, i + 30));
    
    const results = await Promise.all(chunks.map(async (chunk) => {
        const q = query(collection(db, "subjects"), where("orgId", "==", orgId), where("__name__", "in", chunk));
        const snap = await getDocs(q);
        return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }));
    return results.flat();
}

export async function updateSubject(id, data) {
    const docRef = doc(db, "subjects", id);
    await updateDoc(docRef, data);
}

export async function deleteSubject(orgId, id) {
    if (!id || !orgId) throw new Error("Id and OrgId are required");
    const docRef = doc(db, "subjects", id);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return;
    await deleteDoc(docRef);
    await updateOrgStats(orgId, { subjects: increment(-1) });
}