import {
    collection,
    getDocs,
    query,
    where,
    doc,
    addDoc,
    writeBatch,
    orderBy,
    limit,
    deleteDoc,
    getDoc
} from "firebase/firestore";

import { db } from "@/library/firebase";
import {
    transformTableForFirestore,
    transformFromFirestore
} from "@/utils/timetableTransform";

// SAVE
export async function saveTimetable(table, orgId, classId, metadata = {}) {
    if (!orgId || !classId) return;

    const timetableRef = collection(db, "timetables");
    const safeTable = transformTableForFirestore(table);

    // Deactivate previous active timetables for this class/semester
    const q = query(
        timetableRef,
        where("orgId", "==", orgId),
        where("classId", "==", classId),
        where("semester", "==", metadata.semester || 1),
        where("isActive", "==", true)
    );
    const snap = await getDocs(q);
    const batch = writeBatch(db);
    snap.docs.forEach(d => batch.update(d.ref, { isActive: false }));

    const newDocRef = doc(timetableRef);
    batch.set(newDocRef, {
        orgId,
        classId,
        batchId: metadata.batchId || null,
        year: metadata.year || null,
        semester: metadata.semester || 1,
        academicYear: metadata.academicYear || null,
        schedule: safeTable,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
    });

    await batch.commit();
    return newDocRef.id;
}

// GET ONE (Active)
export async function getTimetableByClass(orgId, classId) {
    if (!orgId || !classId) return null;
    try {
        const q = query(
            collection(db, "timetables"),
            where("orgId", "==", orgId),
            where("classId", "==", classId),
            where("isActive", "==", true),
            orderBy("createdAt", "desc"),
            limit(1)
        );
        const snap = await getDocs(q);

        if (snap.empty) return null;

        const data = snap.docs[0].data();

        return {
            id: snap.docs[0].id,
            ...data,
            schedule: transformFromFirestore(data.schedule)
        };
    } catch (e) {
        console.warn("Security restriction or index missing for timetable:", e.message);
        return null;
    }
}

// GET ALL
export async function getAllTimetables(orgId, filters = {}) {
    if (!orgId) return [];

    let q = query(
        collection(db, "timetables"),
        where("orgId", "==", orgId)
    );

    if (filters.isActive !== undefined) q = query(q, where("isActive", "==", filters.isActive));
    if (filters.batchId) q = query(q, where("batchId", "==", filters.batchId));

    const snap = await getDocs(q);

    return snap.docs.map(d => {
        const data = d.data();
        return {
            id: d.id,
            ...data,
            schedule: transformFromFirestore(data.schedule)
        };
    });
}

// DELETE
export async function deleteTimetable(id) {
    const docRef = doc(db, "timetables", id);
    await deleteDoc(docRef);
}

// GET FACULTY SCHEDULE
export async function getFacultySchedule(orgId, facultyId) {
    if (!orgId || !facultyId) return null;

    const q = query(
        collection(db, "timetables"),
        where("orgId", "==", orgId),
        where("isActive", "==", true)
    );
    
    const snap = await getDocs(q);
    const allTables = snap.docs.map(d => d.data());
    
    const facultyView = Array.from({ length: 7 }, () => []); // Supporting full week

    allTables.forEach(t => {
        const schedule = transformFromFirestore(t.schedule);
        if (!schedule || !Array.isArray(schedule)) return;

        schedule.forEach((daySlots, dIdx) => {
            if (!Array.isArray(daySlots)) return;
            daySlots.forEach((slot, sIdx) => {
                if (slot && slot.facultyId === facultyId) {
                    facultyView[dIdx].push({
                        ...slot,
                        dayIndex: dIdx,
                        slotIndex: sIdx,
                        classId: t.classId,
                    });
                }
            });
        });
    });

    return facultyView;
}