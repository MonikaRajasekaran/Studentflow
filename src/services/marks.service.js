import { collection, addDoc, getDocs, query, where, doc, writeBatch } from "firebase/firestore";
import { db } from "@/library/firebase";

/**
 * Saves marks for a batch of students.
 * Includes full academic context for robust tracking.
 */
export async function saveMarks(marksList) {
    if (!Array.isArray(marksList) || marksList.length === 0) return;

    const batch = writeBatch(db);
    const marksRef = collection(db, "marks");

    marksList.forEach(m => {
        if (!m.studentUid || !m.subjectId || !m.batchId) {
            console.error("Missing critical metadata for marks", m);
            return;
        }

        // Use a composite ID to prevent duplicate submissions
        const docId = `${m.studentUid}_${m.classId}_${m.subjectId}_${m.examType}`.replace(/[^a-zA-Z0-9_-]/g, '_');
        const docRef = doc(db, "marks", docId);
        
        batch.set(docRef, {
            ...m,
            score: Number(m.score) || 0,
            maxScore: Number(m.maxScore) || 100,
            createdAt: m.createdAt || new Date(),
            updatedAt: new Date()
        }, { merge: true });
    });

    await batch.commit();
}

/**
 * Fetches marks for a student across their entire history.
 */
export async function getStudentMarks(orgId, studentUid) {
    if (!orgId || !studentUid) return [];
    const q = query(
        collection(db, "marks"),
        where("orgId", "==", orgId),
        where("studentUid", "==", studentUid)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Fetches marks for a specific class/subject/exam.
 */
export async function getClassMarks(orgId, classId, subjectId, examType) {
    let q = query(
        collection(db, "marks"),
        where("orgId", "==", orgId),
        where("classId", "==", classId),
        where("subjectId", "==", subjectId)
    );
    if (examType) q = query(q, where("examType", "==", examType));

    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
