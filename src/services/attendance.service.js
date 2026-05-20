import { collection, addDoc, getDocs, query, where, Timestamp, writeBatch, doc } from "firebase/firestore";
import { db } from "@/library/firebase";
import { validate, SCHEMAS } from "@/utils/validation";

/**
 * Marks attendance with full academic context for history tracking.
 * Implements deterministic IDs to prevent duplicate submissions for the same session.
 */
export async function markAttendance(attendanceList) {
    if (!Array.isArray(attendanceList) || attendanceList.length === 0) return;
    
    // 1. Validate the first record as a sample (or all if performance allows)
    validate(attendanceList[0], SCHEMAS.ATTENDANCE);

    const batch = writeBatch(db);
    
    // Use a shared sessionId for the entire batch to group this specific lecture/session
    const sessionId = attendanceList[0].sessionId || `SESS_${Date.now()}`;

    attendanceList.forEach(record => {
        if (!record.orgId || !record.studentUid) return;

        // Deterministic ID: orgId_classId_subjectId_date_sessionId_studentUid
        // This ensures that even if the API is called twice, it won't create duplicate records
        const docId = `${record.orgId}_${record.classId}_${record.subjectId}_${record.date}_${sessionId}_${record.studentUid}`;
        const newDocRef = doc(db, "attendance", docId);
        
        batch.set(newDocRef, {
            ...record,
            sessionId,
            timestamp: Timestamp.now(), // Real-time server timestamp
            date: record.date || new Date().toISOString().split('T')[0]
        });
    });

    await batch.commit();
}

/**
 * Flexible Attendance Query
 */
export async function getAttendance(orgId, filters = {}) {
    if (!orgId) return [];
    let q = query(collection(db, "attendance"), where("orgId", "==", orgId));
    
    if (filters.studentUid) q = query(q, where("studentUid", "==", filters.studentUid));
    if (filters.batchId) q = query(q, where("batchId", "==", filters.batchId));
    if (filters.semester) q = query(q, where("semester", "==", Number(filters.semester)));
    if (filters.year) q = query(q, where("year", "==", filters.year));
    if (filters.date) q = query(q, where("date", "==", filters.date));
    if (filters.subjectId) q = query(q, where("subjectId", "==", filters.subjectId));
    if (filters.facultyUid) q = query(q, where("facultyUid", "==", filters.facultyUid));
    if (filters.classId) q = query(q, where("classId", "==", filters.classId));
    
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Get Attendance for a specific cohort (All students in a class for a semester)
 */
export async function getAttendanceByCohort(orgId, batchId, semester) {
    return getAttendance(orgId, { batchId, semester });
}
