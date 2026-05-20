/**
 * Calculates dynamic academic details based on batch start year and current institutional settings.
 * 
 * Formula:
 * - Current Year = (Academic Year - Batch Start Year) + 1
 * - Current Semester = ((Current Year - 1) * 2) + Semester In Year
 * 
 * @param {number} batchStartYear - The year the batch was admitted
 * @param {number} durationYears - Total duration of the course in years
 * @param {object} settings - Global academic settings { academicYear, semesterInYear }
 * @returns {object} { currentYear, currentSemester, isCompleted }
 */
export function calculateAcademicDetails(batchStartYear, durationYears, settings) {
    if (!batchStartYear || !settings) {
        return { currentYear: 1, currentSemester: 1, isCompleted: false };
    }

    const { academicYear, semesterInYear } = settings;

    // 1. Calculate Current Year
    // Example: Batch 2024, Academic Year 2025 -> (2025 - 2024) + 1 = 2nd Year
    const currentYear = (academicYear - batchStartYear) + 1;

    // 2. Calculate Current Semester
    // Example: 2nd Year, Semester In Year 1 (Odd) -> ((2 - 1) * 2) + 1 = 3rd Sem
    // Example: 2nd Year, Semester In Year 2 (Even) -> ((2 - 1) * 2) + 2 = 4th Sem
    const currentSemester = ((currentYear - 1) * 2) + semesterInYear;

    // 3. Check if Course is completed
    const isCompleted = currentYear > durationYears;

    return {
        currentYear: Math.max(1, currentYear),
        currentSemester: Math.max(1, currentSemester),
        isCompleted
    };
}
