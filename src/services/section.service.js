import { db } from "@/library/firebase";
import { 
    collection, 
    addDoc, 
    getDocs, 
    getDoc,
    doc, 
    updateDoc, 
    deleteDoc, 
    query, 
    where, 
    serverTimestamp 
} from "firebase/firestore";

export async function addSection(data) {
    return await addDoc(collection(db, "sections"), {
        ...data,
        createdAt: serverTimestamp()
    });
}

export async function getSections(orgId, courseId = null) {
    let q = query(collection(db, "sections"), where("orgId", "==", orgId));
    if (courseId) {
        q = query(q, where("courseId", "==", courseId));
    }
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getSectionById(id) {
    const snap = await getDoc(doc(db, "sections", id));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function updateSection(id, data) {
    return await updateDoc(doc(db, "sections", id), {
        ...data,
        updatedAt: serverTimestamp()
    });
}

export async function deleteSection(id) {
    return await deleteDoc(doc(db, "sections", id));
}
