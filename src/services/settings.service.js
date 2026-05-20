import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/library/firebase";

const CONFIG_PATH = "settings/timetableConfig";

export async function getTimetableConfig(orgId, year = "default") {
    // Attempt to get year-specific config, fallback to "default"
    const configId = year === "default" ? "default" : `year-${year}`;
    const docRef = doc(db, "organizations", orgId, "timetableConfigs", configId);
    let snap;
    try {
        snap = await getDoc(docRef);
        
        // If specific year config doesn't exist, try getting the default one
        if ((!snap || !snap.exists()) && configId !== "default") {
            const defaultRef = doc(db, "organizations", orgId, "timetableConfigs", "default");
            snap = await getDoc(defaultRef);
        }
    } catch (e) {
        console.warn("Security restriction: Falling back to default timetable configuration.");
        // We let it fall through to the hardcoded return below
    }

    if (snap && snap.exists()) return snap.data();
    
    // Hardcoded Default fallback if nothing is in Firestore
    return {
        startTime: "09:00",
        sessionDuration: 50,
        sessionsPerDay: 8,
        workingDays: 5,
        maxTeacherPeriodsPerDay: 6, // Default hard limit for teachers
        slots: [
            { index: 1, type: "session" },
            { index: 2, type: "session" },
            { index: 3, type: "break", name: "Short Break", duration: 15 },
            { index: 4, type: "session" },
            { index: 5, type: "lunch", name: "Lunch Break", duration: 45 },
            { index: 6, type: "session" },
            { index: 7, type: "session" },
            { index: 8, type: "session" }
        ]
    };
}

export async function updateTimetableConfig(orgId, config, year = "default") {
    const configId = year === "default" ? "default" : `year-${year}`;
    const docRef = doc(db, "organizations", orgId, "timetableConfigs", configId);

    await setDoc(docRef, {
        ...config,
        orgId 
    }, { merge: true });
}

export async function getAcademicSettings(orgId) {
    const docRef = doc(db, "organizations", orgId, "settings", "academic");
    const snap = await getDoc(docRef);
    
    if (snap.exists()) return snap.data();
    
    return {
        academicYear: new Date().getFullYear(),
        semesterInYear: 1, // 1 for Odd, 2 for Even
        currentSemester: 1,
        promotionCompleted: false
    };
}

export async function updateAcademicSettings(orgId, settings) {
    const docRef = doc(db, "organizations", orgId, "settings", "academic");
    await setDoc(docRef, settings, { merge: true });
}
