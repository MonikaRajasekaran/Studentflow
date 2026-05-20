// timetableTransform.js

export function transformTableForFirestore(table) {
    const result = {};
    if (!Array.isArray(table)) return result;

    for (let d = 0; d < table.length; d++) {
        result[d] = {};
        if (!Array.isArray(table[d])) continue;

        for (let p = 0; p < table[d].length; p++) {
            const cell = table[d][p];

            result[d][p] = cell
                ? {
                      id: cell.id || null,
                      name: cell.name,
                      facultyName: cell.facultyName || cell.faculty || null,
                      facultyId: cell.facultyId || null,
                      type: cell.type || 'session',
                      isSession: cell.isSession || false,
                      subjectType: cell.subjectType || cell.type || 'theory',
                      isFixed: cell.isFixed || false
                  }
                : null;
        }
    }

    return result;
}

export function transformFromFirestore(schedule) {
    if (!schedule || typeof schedule !== 'object') return [];
    
    // Convert the object representation back to a 2D array
    const dayKeys = Object.keys(schedule).sort((a, b) => Number(a) - Number(b));
    const table = dayKeys.map(dKey => {
        const pKeys = Object.keys(schedule[dKey]).sort((a, b) => Number(a) - Number(b));
        return pKeys.map(pKey => schedule[dKey][pKey]);
    });

    return table;
}