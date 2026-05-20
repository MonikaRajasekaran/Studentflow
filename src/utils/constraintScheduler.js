// constraintScheduler.js

import { debugLog } from './debugLog';

/**
 * Simple pseudo-random generator for deterministic results when needed
 */
class SeededRandom {
    constructor(seed) {
        this.seed = typeof seed === 'number' ? seed : 0.5;
    }
    next() {
        this.seed = (this.seed * 9301 + 49297) % 233280;
        return this.seed / 233280;
    }
}

function buildGlobalTeacherMap(otherSchedules, totalSlots) {
    const map = new Map();
    for (let ts of otherSchedules) {
        const schedule = ts.schedule || [];
        for (let d = 0; d < schedule.length; d++) {
            for (let s = 0; s < totalSlots; s++) {
                const slot = schedule?.[d]?.[s];
                if (slot?.facultyId) {
                    const key = `${slot.facultyId}-${d}-${s}`;
                    map.set(key, true);
                }
            }
        }
    }
    return map;
}

/**
 * Async Timetable Generation to prevent Main-Thread Blocking (Issue 25)
 */
export async function generateTimetable(rawSubjects, otherSchedules = [], config = {}, onProgress) {
    const startTime = performance.now();
    const rng = new SeededRandom(config.seed);

    const DAYS = config.workingDays || 5;
    const SLOTS_CONFIG = config.slots || [];
    const TOTAL_SLOTS = SLOTS_CONFIG.length;
    const MAX_ITERATIONS = config.maxIterations || 100000;
    const MAX_DAILY_LOAD = config.maxTeacherPeriodsPerDay || 6;
    const YIELD_BATCH_SIZE = 500; // Yield every 500 iterations
    let iterations = 0;

    let bestTable = null;
    let minRemaining = Infinity;

    // Normalization
    const subjects = rawSubjects.map(s => {
        const isLab = s.type === "lab";
        const units = Number(s.units || 0);
        const duration = Number(s.labDuration || 2);
        const adjustedUnits = isLab ? Math.floor(units / duration) * duration : units;

        return {
            id: s.id,
            name: s.name,
            facultyId: s.facultyId,
            facultyName: s.facultyName,
            type: s.type || "theory",
            units: adjustedUnits,
            labDuration: duration,
            maxDailyPeriods: Number(s.maxDailyPeriods || (isLab ? duration : 2))
        };
    });

    const totalRequiredPeriods = subjects.reduce((sum, s) => sum + s.units, 0);
    const availableSessionSlots = DAYS * SLOTS_CONFIG.filter(slot => slot.type === 'session').length;

    if (totalRequiredPeriods === 0) return Array.from({ length: DAYS }, () => Array(TOTAL_SLOTS).fill(null));
    
    if (totalRequiredPeriods > availableSessionSlots) {
        const emptyTable = Array.from({ length: DAYS }, () => Array(TOTAL_SLOTS).fill(null));
        for (let d = 0; d < DAYS; d++) {
            SLOTS_CONFIG.forEach((slot, idx) => {
                if (slot.type !== "session") {
                    emptyTable[d][idx] = { name: slot.name || slot.type.toUpperCase(), slotType: slot.type, isFixed: true };
                }
            });
        }
        emptyTable.error = `Capacity Exceeded: Needed ${totalRequiredPeriods}, Available ${availableSessionSlots}`;
        return emptyTable;
    }

    const table = Array.from({ length: DAYS }, () => Array(TOTAL_SLOTS).fill(null));
    const teacherBusy = buildGlobalTeacherMap(otherSchedules, TOTAL_SLOTS);
    const teacherDailyLoad = new Map();
    const subjectRemaining = new Map();
    const subjectDailyCount = new Map();

    // Initialize fixed slots
    for (let d = 0; d < DAYS; d++) {
        SLOTS_CONFIG.forEach((slot, idx) => {
            if (slot.type !== "session") {
                table[d][idx] = { name: slot.name || slot.type.toUpperCase(), slotType: slot.type, isFixed: true };
            }
        });
    }

    const sortedSubjects = [...subjects].sort((a, b) => {
        if (a.type === 'lab' && b.type !== 'lab') return -1;
        if (a.type !== 'lab' && b.type === 'lab') return 1;
        return b.units - a.units;
    });

    sortedSubjects.forEach(sub => {
        subjectRemaining.set(sub.id, sub.units);
    });

    const isSessionSlot = (slotIndex) => SLOTS_CONFIG[slotIndex]?.type === "session";

    function assign(sub, d, s) {
        table[d][s] = { ...sub, slotType: "session", isSession: true, subjectType: sub.type };
        subjectRemaining.set(sub.id, subjectRemaining.get(sub.id) - 1);
        const subDayKey = `${sub.id}-${d}`;
        subjectDailyCount.set(subDayKey, (subjectDailyCount.get(subDayKey) || 0) + 1);
        if (sub.facultyId) {
            teacherBusy.set(`${sub.facultyId}-${d}-${s}`, true);
            const loadKey = `${sub.facultyId}-${d}`;
            teacherDailyLoad.set(loadKey, (teacherDailyLoad.get(loadKey) || 0) + 1);
        }
    }

    function unassign(sub, d, s) {
        table[d][s] = null;
        subjectRemaining.set(sub.id, subjectRemaining.get(sub.id) + 1);
        const subDayKey = `${sub.id}-${d}`;
        subjectDailyCount.set(subDayKey, (subjectDailyCount.get(subDayKey) || 0) - 1);
        if (sub.facultyId) {
            teacherBusy.delete(`${sub.facultyId}-${d}-${s}`);
            const loadKey = `${sub.facultyId}-${d}`;
            teacherDailyLoad.set(loadKey, (teacherDailyLoad.get(loadKey) || 0) - 1);
        }
    }

    function scoreCandidate(sub, d, s) {
        let score = 100;
        const loadKey = `${sub.facultyId}-${d}`;
        const dailyLoad = teacherDailyLoad.get(loadKey) || 0;
        if (dailyLoad >= MAX_DAILY_LOAD - 1) score -= 40;
        if (s > 0 && table[d][s - 1]?.facultyId === sub.facultyId) score -= 30;
        score += rng.next() * 15;
        return score;
    }

    async function backtrack(d, s) {
        iterations++;
        
        // Yield to event loop to prevent UI freeze (Issue 25)
        if (iterations % YIELD_BATCH_SIZE === 0) {
            if (onProgress) onProgress(Math.min(99, Math.floor((iterations / MAX_ITERATIONS) * 100)));
            await new Promise(resolve => setTimeout(resolve, 0));
        }

        if (iterations > MAX_ITERATIONS) return false;
        
        if (d === DAYS) {
            let remaining = 0;
            subjectRemaining.forEach(v => remaining += v);
            if (remaining < minRemaining) {
                minRemaining = remaining;
                bestTable = table.map(row => [...row]);
            }
            return remaining === 0;
        }

        const nextDay = s === TOTAL_SLOTS - 1 ? d + 1 : d;
        const nextSlot = s === TOTAL_SLOTS - 1 ? 0 : s + 1;

        if (!isSessionSlot(s) || table[d][s]) {
            return await backtrack(nextDay, nextSlot);
        }

        // Get remaining subjects once and sort them efficiently
        const activeSubjects = [];
        for (let i = 0; i < sortedSubjects.length; i++) {
            const sub = sortedSubjects[i];
            if (subjectRemaining.get(sub.id) > 0) {
                activeSubjects.push({ sub, score: scoreCandidate(sub, d, s) });
            }
        }
        
        // Only sort if we have multiple options
        if (activeSubjects.length > 1) {
            activeSubjects.sort((a, b) => b.score - a.score);
        }

        for (let i = 0; i < activeSubjects.length; i++) {
            const { sub } = activeSubjects[i];
            const isLab = sub.type === 'lab';
            const duration = isLab ? sub.labDuration : 1;
            
            // Fast-Path Constraint Checks
            if (sub.facultyId && teacherBusy.has(`${sub.facultyId}-${d}-${s}`)) continue;
            
            const subDayKey = `${sub.id}-${d}`;
            const dailySubCount = subjectDailyCount.get(subDayKey) || 0;
            if (dailySubCount + duration > sub.maxDailyPeriods) continue;

            const loadKey = `${sub.facultyId}-${d}`;
            if ((teacherDailyLoad.get(loadKey) || 0) + duration > MAX_DAILY_LOAD) continue;

            if (!isLab && (dailySubCount >= 2 || (s > 0 && table[d][s - 1]?.id === sub.id))) continue;
            if (isLab && dailySubCount >= duration) continue;

            if (isLab) {
                let possible = true;
                if (s + duration > TOTAL_SLOTS) possible = false;
                else {
                    for (let j = 0; j < duration; j++) {
                        const cs = s + j;
                        if (!isSessionSlot(cs) || table[d][cs] || (sub.facultyId && teacherBusy.has(`${sub.facultyId}-${d}-${cs}`))) {
                            possible = false;
                            break;
                        }
                    }
                }

                if (possible) {
                    for (let j = 0; j < duration; j++) assign(sub, d, s + j);
                    const nextStepDay = (s + duration - 1) === TOTAL_SLOTS - 1 ? d + 1 : d;
                    const nextStepSlot = (s + duration - 1) === TOTAL_SLOTS - 1 ? 0 : (s + duration);
                    if (await backtrack(nextStepDay, nextStepSlot)) return true;
                    for (let j = 0; j < duration; j++) unassign(sub, d, s + j);
                }
            } else {
                assign(sub, d, s);
                if (await backtrack(nextDay, nextSlot)) return true;
                unassign(sub, d, s);
            }
        }

        return await backtrack(nextDay, nextSlot);
    }

    const success = await backtrack(0, 0);
    if (onProgress) onProgress(100);
    const endTime = performance.now();
    debugLog.perf('Timetable Generation (Async)', endTime - startTime);
    return success ? table : (bestTable || table);
}