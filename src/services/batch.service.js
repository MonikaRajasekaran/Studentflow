import { collection, addDoc, getDocs, query, where, doc, getDoc, updateDoc, writeBatch,deleteDoc } from "firebase/firestore";
import { db } from "@/library/firebase";
import { addClass } from "./class.service";
import { getAcademicSettings } from "./settings.service";
import { getSections } from "./section.service";

/**
 * Creates a new student batch and initializes its first class instance.
 */
export async function createBatch(orgId, data) {
    const { courseId, courseName, departmentId, startYear, endYear, durationYears, sectionCount = 1 } = data;
    
    // 1. Create the Batch record
    const batchDoc = await addDoc(collection(db, "batches"), {
        orgId,
        courseId,
        courseName,
        departmentId,
        startYear,
        endYear,
        durationYears,
        currentYear: data.currentYear || 1,
        currentSemester: data.currentSemester || 1,
        status: "active",
        createdAt: new Date()
    });

    // 2. Create Section Instances (Classes) for the CURRENT state
    const sections = await getSections(orgId, courseId);
    const classPromises = [];

    const targetYear = data.currentYear || 1;
    const targetSem = data.currentSemester || 1;

    if (sections.length > 0) {
        sections.forEach(sec => {
            classPromises.push(addClass({
                orgId,
                batchId: batchDoc.id,
                departmentId,
                courseId,
                courseName,
                year: targetYear,
                semester: targetSem,
                section: sec.name,
                name: `${courseName} - Sem ${targetSem} (Sec ${sec.name})`
            }));
        });
    } else {
        // Fallback to Section A if no sections defined
        classPromises.push(addClass({
            orgId,
            batchId: batchDoc.id,
            departmentId,
            courseId,
            courseName,
            year: targetYear,
            semester: targetSem,
            section: "A",
            name: `${courseName} - Sem ${targetSem} (Sec A)`
        }));
    }

    await Promise.all(classPromises);
    return batchDoc.id;
}

/**
 * Promotes a batch to the next year/semester.
 */
export async function promoteBatch(orgId, batchId) {
    if (!orgId || !batchId) return;

    const batchRef = doc(db, "batches", batchId);
    const snap = await getDoc(batchRef);
    if (!snap.exists()) throw new Error("Batch not found");
    
    const batchData = snap.data();
    const currentSemester = batchData.currentSemester || 1;
    
    // Increment semester by 1
    const nextSemester = currentSemester + 1;
    // Calculate the corresponding academic year (assuming 2 semesters per year)
    const nextYear = Math.ceil(nextSemester / 2);
    
    if (nextYear > batchData.durationYears) {
        await updateDoc(batchRef, { status: "graduated" });
        return;
    }

    const firestoreBatch = writeBatch(db);

    // 1. Update batch state
    firestoreBatch.update(batchRef, {
        currentYear: nextYear,
        currentSemester: nextSemester
    });

    // 2. Update existing Classes associated with this batch
    const classesQuery = query(
        collection(db, "classes"),
        where("orgId", "==", orgId),
        where("batchId", "==", batchId)
    );
    const classSnap = await getDocs(classesQuery);
    classSnap.docs.forEach(cDoc => {
        const cData = cDoc.data();
        const sectionLabel = cData.section ? `(Sec ${cData.section})` : "";
        firestoreBatch.update(cDoc.ref, {
            year: nextYear,
            semester: nextSemester,
            name: `${batchData.courseName} - Sem ${nextSemester} ${sectionLabel}`.trim()
        });
    });

    // 3. Update all students in this batch (redundant but safe if metadata is used)
    const studentsQuery = query(
        collection(db, "users"),
        where("orgId", "==", orgId),
        where("batchId", "==", batchId),
        where("role", "==", "STUDENT")
    );
    const studentSnap = await getDocs(studentsQuery);
    
    if (studentSnap.empty) {
        console.warn(`No students found for batch ${batchId}. Promotion will only affect class containers.`);
    } else {
        studentSnap.docs.forEach(sDoc => {
            firestoreBatch.update(sDoc.ref, { 
                year: nextYear,
                semester: nextSemester
            });
        });
    }

    await firestoreBatch.commit();
}

/**
 * Retrieves all batches for a specific organization.
 */
export async function getBatches(orgId) {
    if (!orgId) return [];
    const q = query(collection(db, "batches"), where("orgId", "==", orgId));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

/**
 * Retrieves a single batch by its ID.
 */
export async function getBatchById(id) {
    if (!id) return null;
    const docRef = doc(db, "batches", id);
    const snap = await getDoc(docRef);
    if (snap.exists()) return { id: snap.id, ...snap.data() };
    return null;
}
/**
 * Deletes a batch and its associated classes (only if no students).
 */
export async function deleteBatch(orgId, id) {
    if (!orgId || !id) throw new Error("OrgId and BatchId required");
    
    // Check for students in this batch
    const studentsQuery = query(
        collection(db, "users"),
        where("orgId", "==", orgId),
        where("batchId", "==", id),
        where("role", "==", "STUDENT")
    );
    const studentSnap = await getDocs(studentsQuery);
    
    if (!studentSnap.empty) {
        throw new Error("Cannot delete batch with enrolled students. Archive students first.");
    }
    
    // Delete associated classes
    const classesQuery = query(
        collection(db, "classes"),
        where("orgId", "==", orgId),
        where("batchId", "==", id)
    );
    const classSnap = await getDocs(classesQuery);
    
    const batch = writeBatch(db);
    let deletedClassesCount = 0;
    classSnap.docs.forEach(doc => {
        batch.delete(doc.ref);
        deletedClassesCount++;
    });
    batch.delete(doc(db, "batches", id));
    
    await batch.commit();

    if (deletedClassesCount > 0) {
        const { updateOrgStats } = await import("./analytics.service");
        const { increment } = await import("firebase/firestore");
        await updateOrgStats(orgId, { classes: increment(-deletedClassesCount) });
    }
}

/**
 * Ensures a batch document exists for a given course and start year.
 * If not, creates it and returns the ID.
 */
export async function ensureBatchExists(orgId, { courseId, departmentId, startYear, durationYears }) {
    if (!orgId || !courseId || !startYear) throw new Error("Missing required fields for batch verification");

    const q = query(
        collection(db, "batches"),
        where("orgId", "==", orgId),
        where("courseId", "==", courseId),
        where("startYear", "==", Number(startYear))
    );

    const snap = await getDocs(q);
    if (!snap.empty) return snap.docs[0].id;

    // Create a new batch if it doesn't exist
    const courseRef = doc(db, "courses", courseId);
    const courseSnap = await getDoc(courseRef);
    const courseData = courseSnap.exists() ? courseSnap.data() : { name: "Unknown Course" };

    // Calculate current state based on institutional settings
    const settings = await getAcademicSettings(orgId);
    
    let currentYear = 1;
    let currentSemester = 1;
    
    if (settings) {
        currentYear = Math.max(1, (settings.academicYear - Number(startYear)) + 1);
        currentSemester = Math.max(1, ((currentYear - 1) * 2) + settings.semesterInYear);
        
        // Cap to duration
        const dur = Number(durationYears) || courseData.durationYears || 3;
        currentYear = Math.min(currentYear, dur);
        currentSemester = Math.min(currentSemester, dur * 2);
    }

    return await createBatch(orgId, {
        courseId,
        courseName: courseData.name,
        departmentId,
        startYear: Number(startYear),
        endYear: Number(startYear) + (Number(durationYears) || 3),
        durationYears: Number(durationYears) || 3,
        currentYear,
        currentSemester
    });
}

