import { collection, addDoc, getDocs, query, where, doc, getDoc, updateDoc, deleteDoc, increment, setDoc } from "firebase/firestore";
import { db } from "@/library/firebase";
import { updateOrgStats } from "./analytics.service";

export async function addClass(data, customId = null) {
    if (!data.orgId) throw new Error("OrgId is required");
    let docRef;
    let isNewDoc = true;
    
    if (customId) {
        docRef = doc(db, "classes", customId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
            isNewDoc = false;
        }
        await setDoc(docRef, data, { merge: true });
    } else {
        docRef = await addDoc(collection(db, "classes"), data);
    }
    
    if (isNewDoc) {
        await updateOrgStats(data.orgId, { classes: increment(1) });
    }
    return docRef;
}

export async function getClasses(orgId) {
    if (!orgId) return [];
    const q = query(collection(db, "classes"), where("orgId", "==", orgId));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getClassById(id) {
    const docRef = doc(db, "classes", id);
    const snap = await getDoc(docRef);
    if (snap.exists()) return { id: snap.id, ...snap.data() };
    return null;
}

export async function getClassesByIds(orgId, ids) {
    if (!orgId || !ids || ids.length === 0) return [];
    // Firestore 'in' query limit is usually 30 elements
    const chunks = [];
    for (let i = 0; i < ids.length; i += 30) {
        chunks.push(ids.slice(i, i + 30));
    }
    
    const results = await Promise.all(chunks.map(async (chunk) => {
        const q = query(collection(db, "classes"), where("orgId", "==", orgId), where("__name__", "in", chunk));
        const snap = await getDocs(q);
        return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }));
    
    return results.flat();
}

export async function updateClass(id, data) {
    const docRef = doc(db, "classes", id);
    await updateDoc(docRef, data);
}

export async function deleteClass(orgId, classId) {
    let finalOrgId = orgId;
    let finalClassId = classId;
    if (!classId) {
        finalClassId = orgId;
        finalOrgId = null;
    }
    if (!finalClassId) throw new Error("ClassId is required");
    
    const classDocRef = doc(db, "classes", finalClassId);
    const snap = await getDoc(classDocRef);
    if (!snap.exists()) {
        return; // Already deleted
    }
    
    finalOrgId = snap.data().orgId || finalOrgId;
    
    await deleteDoc(classDocRef);
    if (finalOrgId) {
        await updateOrgStats(finalOrgId, { classes: increment(-1) });
    }
}
