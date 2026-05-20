import { collection, addDoc, getDocs, query, where, doc, getDoc, deleteDoc, updateDoc } from "firebase/firestore";
import { db } from "@/library/firebase";
import { addClass } from "./class.service";

/**
 * Creates a mapping between faculty and subject for a specific class/batch.
 */
export async function addMapping(data) {
    return await addDoc(collection(db, "facultyMap"), {
        ...data,
        createdAt: new Date()
    });
}

/**
 * Fetches mappings for a specific cohort instance.
 */
export async function getMappingsForCohort(orgId, batchId, semester) {
    if (!orgId || !batchId || !semester) return [];
    const q = query(
        collection(db, "facultyMap"), 
        where("orgId", "==", orgId),
        where("batchId", "==", batchId),
        where("semester", "==", Number(semester))
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Legacy support: Get mappings for a class (uses its current batch/sem)
 */
export async function getMappingsByClass(orgId, classId) {
    if (!orgId || !classId) return [];
    const classSnap = await getDoc(doc(db, "classes", classId));
    if (!classSnap.exists()) return [];
    const classData = classSnap.data();

    const q = query(
        collection(db, "facultyMap"), 
        where("orgId", "==", orgId),
        where("batchId", "==", classData.batchId),
        where("semester", "==", Number(classData.semester))
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Fetches all mappings for a specific faculty member.
 */
export async function getMappingsByFaculty(orgId, facultyId) {
    if (!orgId || !facultyId) return [];
    const q = query(
        collection(db, "facultyMap"), 
        where("orgId", "==", orgId),
        where("facultyId", "==", facultyId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Fetches all mappings for an organization (Admin List View).
 */
export async function getMappings(orgId) {
    if (!orgId) return [];
    const q = query(collection(db, "facultyMap"), where("orgId", "==", orgId));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Deletes a mapping record.
 */
export async function deleteMapping(id) {
    if (!id) return;
    await deleteDoc(doc(db, "facultyMap", id));
}

/**
 * Fetches a single mapping record by ID.
 */
export async function getMappingById(id) {
    if (!id) return null;
    const snap = await getDoc(doc(db, "facultyMap", id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
}

/**
 * Updates a mapping record.
 */
export async function updateMapping(id, data) {
    if (!id) return;
    await updateDoc(doc(db, "facultyMap", id), data);
}
