import { collection, addDoc, getDocs, query, where, doc, getDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { db, auth } from "@/library/firebase";

export async function addFaculty(data) {
    await addDoc(collection(db, "users"), data);
}

export async function getFaculty(orgId) {
    if (!orgId) return [];
    const q = query(collection(db, "users"), where("orgId", "==", orgId), where("role", "==", "FACULTY"));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getFacultyById(id) {
    const docRef = doc(db, "users", id);
    const snap = await getDoc(docRef);
    if (snap.exists()) return { id: snap.id, ...snap.data() };
    return null;
}

export async function updateFaculty(id, data) {
    const docRef = doc(db, "users", id);
    await updateDoc(docRef, data);
}

export async function deleteFaculty(id) {
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw new Error("Unauthorized: No ID token found");

    const res = await fetch("/api/users/delete", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ uid: id })
    });

    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to delete faculty member");
    }
}
