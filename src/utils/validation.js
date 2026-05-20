/**
 * Lightweight but robust schema validation for Firestore documents
 * Prevents "Dirty Data" from corrupting the production database (Issue 46)
 */

export const validate = (data, schema) => {
    const errors = [];
    Object.keys(schema).forEach(field => {
        const rule = schema[field];
        const value = data[field];

        // 1. Required Check
        if (rule.required && (value === undefined || value === null || value === "")) {
            errors.push(`${field} is required`);
            return;
        }

        // 2. Type Check
        if (value !== undefined && value !== null && value !== "") {
            if (rule.type === 'number' && isNaN(Number(value))) {
                errors.push(`${field} must be a number`);
            }
            if (rule.type === 'string' && typeof value !== 'string') {
                errors.push(`${field} must be a string`);
            }
            if (rule.type === 'array' && !Array.isArray(value)) {
                errors.push(`${field} must be an array`);
            }
            
            // 3. Logic & Format Check
            if (rule.min !== undefined && value < rule.min) {
                errors.push(`${field} must be at least ${rule.min}`);
            }
            if (rule.regex && !rule.regex.test(value)) {
                errors.push(`${field} format is invalid`);
            }
        }
    });

    if (errors.length > 0) {
        const msg = `Validation Error: ${errors.join(", ")}`;
        console.error(msg);
        throw new Error(msg);
    }
    return true;
};

export const SCHEMAS = {
    STUDENT: {
        name: { required: true, type: 'string' },
        email: { required: true, type: 'string', regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
        rollNo: { required: true },
        studentId: { required: true, type: 'string' },
        orgId: { required: true, type: 'string' },
        batchId: { required: true, type: 'string' },
        classId: { required: true, type: 'string' },
        role: { required: true, type: 'string' },
        currentYear: { required: false, type: 'number' },
        currentSemester: { required: false, type: 'number' }
    },
    FACULTY: {
        name: { required: true, type: 'string' },
        email: { required: true, type: 'string', regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
        facultyId: { required: true, type: 'string' },
        orgId: { required: true, type: 'string' },
        role: { required: true, type: 'string' }
    },
    ATTENDANCE: {
        studentUid: { required: true, type: 'string' },
        studentName: { required: true, type: 'string' },
        orgId: { required: true, type: 'string' },
        classId: { required: true, type: 'string' },
        subjectId: { required: true, type: 'string' },
        date: { required: true, type: 'string' },
        status: { required: true, type: 'string' },
        semester: { required: true, type: 'number' },
        academicYear: { required: true, type: 'string' },
        sessionId: { required: true, type: 'string' }
    },
    SUBJECT: {
        name: { required: true, type: 'string' },
        code: { required: true, type: 'string' },
        orgId: { required: true, type: 'string' },
        departmentId: { required: true, type: 'string' }
    },
    TIMETABLE: {
        name: { required: true, type: 'string' },
        classId: { required: true, type: 'string' },
        orgId: { required: true, type: 'string' },
        schedule: { required: true, type: 'array' }
    }
};
