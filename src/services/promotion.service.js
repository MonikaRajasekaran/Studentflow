import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/library/firebase";
import { getAcademicSettings } from "./settings.service";

/**
 * Generates a preview of the promotion, showing how many students
 * will transition from their current semester to the next.
 */
export async function getPromotionPreview(orgId, batchYear, targetYear, targetSemInYear) {
    if (!orgId || !targetYear || !targetSemInYear) return [];

    let q = query(
        collection(db, "users"),
        where("orgId", "==", orgId),
        where("role", "==", "STUDENT")
    );

    if (batchYear) {
        q = query(q, where("admissionYear", "==", String(batchYear)));
    }

    const snap = await getDocs(q);
    const students = snap.docs.map(d => d.data());

    // Grouping by currentSemester to show transformations
    const transformations = {};
    students.forEach(student => {
        if (student.isDeleted) return;
        if (student.status === "completed") return;

        const startYear = Number(student.admissionYear || student.startYear);
        if (!startYear) return;

        // Sync with API: Handle future admissions with Math.max(1, ...)
        if (targetYear < startYear) return; 

        const nextYear = Math.max(1, (targetYear - startYear) + 1);
        const nextSem = ((nextYear - 1) * 2) + targetSemInYear;

        const durationYears = student.durationYears || (student.totalSemesters ? Math.ceil(student.totalSemesters / 2) : 3);
        const maxSem = student.totalSemesters || (durationYears * 2);
        
        const isGraduating = nextSem > maxSem;
        const resultSem = isGraduating ? "Completed" : nextSem;
        
        const currentSem = student.currentSemester || 0;
        const key = `${currentSem}|${resultSem}`;
        
        if (!transformations[key]) {
            transformations[key] = {
                currentSemester: currentSem,
                nextSemester: resultSem,
                studentCount: 0
            };
        }
        transformations[key].studentCount++;
    });

    return Object.values(transformations).sort((a, b) => {
        return Number(a.currentSemester) - Number(b.currentSemester);
    });
}

/**
 * Triggers the promotion via the secure server-side API.
 */
export async function runPromotion(orgId, batchYear, targetYear, targetSemInYear) {
    const res = await fetch("/api/promote", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ orgId, batchYear, targetYear, targetSemInYear })
    });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to promote students");
    }

    return await res.json();
}
