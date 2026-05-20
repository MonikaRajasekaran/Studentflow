"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { getMappingsByFaculty } from "@/services/mapping.service";
import { getSubjectsByIds, getSubjects } from "@/services/subject.service";
import { getClassesByIds } from "@/services/class.service";
import { getBatches } from "@/services/batch.service";
import { getDepartments } from "@/services/department.service";
import { getUsersByRole } from "@/services/user.service";
import { markAttendance } from "@/services/attendance.service";
import { getFacultySchedule } from "@/services/timetable.service";
import { getAcademicSettings } from "@/services/settings.service";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuClipboardList,
    LuHistory,
    LuLayers,
    LuX,
    LuSearch,
    LuCloud,
    LuTriangleAlert,
    LuActivity,
    LuCircleCheck,
    LuUserCheck,
    LuUserX,
    LuBookOpen
} from "react-icons/lu";

export default function FacultyAttendancePage() {
    const { user, loading } = useAuth();

    // Context Data
    const [mappings, setMappings] = useState([]);
    const [assignedClasses, setAssignedClasses] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [batches, setBatches] = useState([]);
    const [subjectsForClass, setSubjectsForClass] = useState([]);
    const [allOrgSubjects, setAllOrgSubjects] = useState([]);
    const [todaySessions, setTodaySessions] = useState([]);
    const [academicSettings, setAcademicSettings] = useState(null);

    // Selections
    const [selectedClassId, setSelectedClassId] = useState("");
    const [selectedSubjectId, setSelectedSubjectId] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    // Roster & Attendance
    const [students, setStudents] = useState([]);
    const [attendanceData, setAttendanceData] = useState({});
    const [selectedClassData, setSelectedClassData] = useState(null);

    // UI States
    const [isLoadingContext, setIsLoadingContext] = useState(false);
    const [isLoadingStudents, setIsLoadingStudents] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // 1. Initial Load: Get faculty mappings and institutional structure
    useEffect(() => {
        async function loadFacultyContext() {
            if (!user) return;
            setIsLoadingContext(true);
            try {
                const [maps, depts, batchList, subjects, acad] = await Promise.all([
                    getMappingsByFaculty(user.orgId, user.id),
                    getDepartments(user.orgId),
                    getBatches(user.orgId),
                    getSubjects(user.orgId),
                    getAcademicSettings(user.orgId)
                ]);
                setMappings(maps);
                setDepartments(depts);
                setBatches(batchList);
                setAllOrgSubjects(subjects);
                setAcademicSettings(acad);

                const uniqueClassIds = [...new Set(maps.map(m => m.classId).filter(Boolean))];
                const classDetails = await getClassesByIds(user.orgId, uniqueClassIds);
                setAssignedClasses(classDetails);

                // Load Today's Schedule
                const schedule = await getFacultySchedule(user.orgId, user.id);
                if (schedule) {
                    const todayIdx = new Date().getDay(); // 0 is Sunday, 1 is Monday...
                    // Map Sunday (0) to index 6 if your schedule uses 0-6 as Mon-Sun, 
                    // or adjust based on your timetableTransform logic.
                    // Our getFacultySchedule returns Array(7) starting from Monday (0) or Sunday (0)?
                    // Let's assume 0=Monday, 6=Sunday for the timetable.
                    const currentDayIdx = todayIdx === 0 ? 6 : todayIdx - 1; 
                    setTodaySessions(schedule[currentDayIdx] || []);
                }
            } catch (error) {
                console.error("Context Load Error:", error);
            } finally {
                setIsLoadingContext(false);
            }
        }
        loadFacultyContext();
    }, [user]);

    // 2. Class Selection Load: Get subjects for the class and student roster
    useEffect(() => {
        if (!selectedClassId || !user?.orgId) {
            setSubjectsForClass([]);
            setStudents([]);
            setAttendanceData({});
            setSelectedClassData(null);
            return;
        }

        async function loadClassContext() {
            setIsLoadingStudents(true);
            try {
                const classMaps = mappings.filter(m => m.classId === selectedClassId);
                const subjectIds = [...new Set(classMaps.map(m => m.subjectId).filter(Boolean))];

                const subjects = await getSubjectsByIds(user.orgId, subjectIds);
                setSubjectsForClass(subjects);

                const cls = assignedClasses.find(c => c.id === selectedClassId);
                setSelectedClassData(cls);

                const list = await getUsersByRole(user.orgId, "STUDENT", selectedClassId);
                const roster = list || [];
                setStudents(roster);

                const initial = {};
                roster.forEach(s => initial[s.id] = true);
                setAttendanceData(initial);
            } catch (error) {
                console.error("Class Context Error:", error);
                setStudents([]);
                setAttendanceData({});
            } finally {
                setIsLoadingStudents(false);
            }
        }
        loadClassContext();
    }, [selectedClassId, mappings, assignedClasses, user]);

    const filteredStudents = students.filter(s =>
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.rollNo?.toString().includes(searchQuery)
    );

    const toggleAttendance = (id) => {
        setAttendanceData(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const markAll = (val) => {
        const updated = {};
        students.forEach(s => updated[s.id] = val);
        setAttendanceData(updated);
    };

    async function submit() {
        if (!selectedClassId || !selectedSubjectId) {
            return Notiflix.Notify.warning("Please select both class and subject.");
        }

        setIsSubmitting(true);
        try {
            const selectedSubject = subjectsForClass.find(s => s.id === selectedSubjectId);

            const sessionId = `${selectedClassId}_${selectedSubjectId}_${Date.now()}`;
            const attendanceList = students.map(s => ({
                studentUid: s.id,
                studentName: s.name,
                classId: selectedClassId,
                subjectId: selectedSubjectId || "GENERAL",
                subjectName: selectedSubject?.subjectName || selectedSubject?.name || "General Session",
                batchId: selectedClassData?.batchId || null,
                courseId: selectedClassData?.courseId || null,
                year: selectedClassData?.year || null,
                semester: (() => {
                    const batch = batches.find(b => b.id === selectedClassData?.batchId);
                    const startYear = batch?.startYear || selectedClassData?.batchStartYear;
                    if (startYear && academicSettings) {
                        const currentYear = (academicSettings.academicYear - startYear) + 1;
                        return ((currentYear - 1) * 2) + academicSettings.semesterInYear;
                    }
                    return Number(selectedClassData?.semester) || 1;
                })(),
                status: (attendanceData[s.id] ?? true) ? "PRESENT" : "ABSENT",
                isPresent: attendanceData[s.id] ?? true,
                facultyUid: user.id,
                orgId: user.orgId,
                date: new Date().toISOString().split('T')[0],
                sessionId
            }));

            await markAttendance(attendanceList);
            Notiflix.Notify.success("Attendance synchronized with cloud records!");
        } catch (error) {
            Notiflix.Notify.failure("Synchronization Failed: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    const presentCount = Object.values(attendanceData).filter(v => v).length;
    const absentCount = students.length - presentCount;

    if (loading || isLoadingContext) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-blue-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Loading today's sessions...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-7xl pb-32 pt-8">
            <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <div className="flex items-center gap-4 mb-2">
                        <LuClipboardList className="h-10 w-10 text-blue-600" />
                        <h1 className="text-5xl font-black text-slate-900 tracking-tight">Session Attendance</h1>
                    </div>
                    <p className="text-slate-500 font-medium italic ml-14">Real-time attendance tracking for assigned academic sessions</p>
                </div>
                <Link
                    href="/faculty/attendance/history"
                    className="bg-white border border-slate-200 text-slate-600 px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-slate-50 transition-all shadow-sm flex items-center gap-3 active:scale-95"
                >
                    <LuHistory className="h-4 w-4 text-blue-500" /> View Audit History
                </Link>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                <aside className="lg:col-span-4 space-y-8 animate-in fade-in slide-in-from-left-8 duration-1000">
                    <div className="bg-slate-900 p-10 rounded-[3rem] text-white shadow-2xl shadow-slate-200 overflow-hidden relative group">
                        <LuLayers className="absolute -right-8 -top-8 h-32 w-32 text-blue-500 opacity-10 group-hover:rotate-12 transition-transform duration-700" />
                        <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-400 mb-8 flex items-center gap-2 relative z-10">
                            <LuLayers className="h-3 w-3" /> Session Parameters
                        </h3>

                        <div className="space-y-8 relative z-10">
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Institutional Target</label>
                                <div className="relative">
                                    <select
                                        className="w-full bg-white/10 border-none rounded-2xl px-6 py-5 text-lg font-black text-white focus:ring-4 focus:ring-blue-500/20 transition-all outline-none appearance-none cursor-pointer"
                                        value={selectedClassId}
                                        onChange={(e) => {
                                            setSelectedClassId(e.target.value);
                                            setSelectedSubjectId("");
                                        }}
                                    >
                                        <option className="text-slate-900" value="">Select Assigned Class</option>
                                        {assignedClasses.map(c => {
                                            const batch = batches.find(b => b.id === c.batchId);
                                            const dept = departments.find(d => d.id === (c.departmentId || batch?.departmentId));
                                            return (
                                                <option className="text-slate-900 font-medium" key={c.id} value={c.id}>
                                                    {dept ? `${dept.name} - ` : ""}{c.name} ({c.section})
                                                </option>
                                            );
                                        })}
                                    </select>
                                    <LuLayers className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-white/30 pointer-events-none" />
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Academic Subject</label>
                                <div className="relative">
                                    <select
                                        className="w-full bg-white/10 border-none rounded-2xl px-6 py-5 text-lg font-black text-white focus:ring-4 focus:ring-blue-500/20 transition-all outline-none appearance-none cursor-pointer disabled:opacity-30"
                                        value={selectedSubjectId}
                                        disabled={!selectedClassId}
                                        onChange={(e) => setSelectedSubjectId(e.target.value)}
                                    >
                                        <option className="text-slate-900" value="">Select Session Unit</option>
                                        {subjectsForClass.map(s => (
                                            <option className="text-slate-900 font-medium" key={s.id} value={s.id}>
                                                {s.subjectName || s.name}
                                            </option>
                                        ))}
                                    </select>
                                    <LuBookOpen className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-white/30 pointer-events-none" />
                                </div>
                            </div>

                            {selectedClassId && students.length > 0 && (
                                <div className="mt-12 pt-10 border-t border-white/5 space-y-6">
                                    <div className="flex justify-between items-end">
                                        <div className="space-y-1">
                                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Present</span>
                                            <div className="text-4xl font-black text-green-400 leading-none">{presentCount}</div>
                                        </div>
                                        <div className="text-right space-y-1">
                                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Absent</span>
                                            <div className="text-4xl font-black text-rose-400 leading-none">{absentCount}</div>
                                        </div>
                                    </div>
                                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-blue-500 to-green-400 transition-all duration-1000 ease-out"
                                            style={{ width: `${(presentCount / students.length) * 100}%` }}
                                        />
                                    </div>
                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] text-center opacity-60">
                                        {Math.round((presentCount / students.length) * 100)}% Institutional Presence
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Today's Suggested Sessions */}
                    {todaySessions.length > 0 && (
                        <div className="card p-6 bg-white border border-slate-100 shadow-xl shadow-slate-100 rounded-[2rem] space-y-4">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600 mb-4">Today's Schedule</h3>
                            <div className="space-y-3">
                                {todaySessions.map((session, idx) => {
                                    const cls = assignedClasses.find(c => c.id === session.classId);
                                    const subjectDoc = allOrgSubjects.find(s => s.id === session.subjectId);
                                    const batch = batches.find(b => b.id === cls?.batchId);
                                    
                                    return (
                                        <button 
                                            key={idx}
                                            onClick={() => {
                                                setSelectedClassId(session.classId);
                                                setSelectedSubjectId(session.subjectId);
                                            }}
                                            className={`w-full text-left p-4 rounded-2xl border-2 transition-all hover:scale-[1.02] active:scale-95 ${
                                                selectedClassId === session.classId && selectedSubjectId === session.subjectId
                                                ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-100"
                                                : "bg-slate-50 border-slate-50 text-slate-600 hover:border-blue-200"
                                            }`}
                                        >
                                            <div className="flex justify-between items-center">
                                                <div className="flex-grow">
                                                    <div className={`text-[10px] font-black uppercase tracking-widest mb-1 ${selectedClassId === session.classId && selectedSubjectId === session.subjectId ? "text-blue-200" : "text-slate-400"}`}>
                                                        Slot {session.slotIndex + 1} • {batch?.name || "Academic Year"}
                                                    </div>
                                                    <div className="font-black text-sm mb-0.5">{subjectDoc?.subjectName || subjectDoc?.name || "Unknown Subject"}</div>
                                                    <div className={`text-[10px] font-bold ${selectedClassId === session.classId && selectedSubjectId === session.subjectId ? "text-blue-100" : "text-slate-500"}`}>
                                                        {cls?.name} ({cls?.section})
                                                    </div>
                                                </div>
                                                <div className={`h-10 w-10 shrink-0 rounded-2xl flex items-center justify-center transition-all ${selectedClassId === session.classId && selectedSubjectId === session.subjectId ? "bg-blue-500 text-white" : "bg-white text-blue-600 shadow-sm"}`}>
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                                    </svg>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </aside>

                <main className="lg:col-span-8 animate-in fade-in slide-in-from-right-8 duration-1000">
                    {!selectedClassId ? (
                        <div className="bg-white h-[600px] flex flex-col items-center justify-center border-2 border-dashed border-slate-200 text-slate-300 rounded-[4rem] group hover:border-blue-200 transition-colors">
                            <LuClipboardList className="h-24 w-24 mb-8 opacity-10 group-hover:opacity-20 group-hover:scale-110 transition-all duration-700" />
                            <p className="font-black uppercase tracking-[0.3em] text-[10px] text-slate-400">Awaiting Session Selection</p>
                            <p className="text-sm text-slate-400 mt-4 italic font-medium">Select a class from the sidebar to initialize the roster</p>
                        </div>
                    ) : isLoadingStudents ? (
                        <div className="bg-white h-[600px] flex flex-col items-center justify-center rounded-[4rem] border border-slate-100 shadow-sm">
                            <LuActivity className="h-12 w-12 text-blue-600 animate-spin mb-6" />
                            <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-[10px] animate-pulse">Updating class attendance...</p>
                        </div>
                    ) : (
                        <div className="space-y-8">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 px-4">
                                <div>
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Student Roster</h2>
                                    <div className="flex items-center gap-3 mt-1">
                                        <span className="flex items-center gap-2 text-[10px] font-black text-blue-600 uppercase tracking-[0.3em]">
                                            <LuUserCheck className="h-3 w-3" /> Mark My Class Mode
                                        </span>
                                        <span className="h-1 w-1 rounded-full bg-slate-300" />
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">{students.length} Total Enrolled</span>
                                    </div>
                                </div>
                                <div className="flex gap-4 w-full md:w-auto">
                                    <div className="relative flex-grow md:flex-grow-0 group">
                                        <input
                                            type="text"
                                            placeholder="Find absentee..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full md:w-72 bg-white border border-slate-100 shadow-sm rounded-2xl px-6 py-4 text-sm font-bold placeholder:text-slate-300 focus:ring-4 focus:ring-blue-500/10 transition-all pl-14 outline-none"
                                        />
                                        <LuSearch className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 h-5 w-5 group-focus-within:text-blue-500 transition-colors" />
                                    </div>
                                    <button
                                        onClick={() => markAll(true)}
                                        className="bg-white border border-slate-200 text-slate-600 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-slate-50 transition-all flex items-center gap-2 active:scale-95 shadow-sm"
                                    >
                                        <LuCircleCheck className="h-4 w-4 text-green-500" /> Reset All
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {filteredStudents.length === 0 ? (
                                    <div className="md:col-span-2 p-20 bg-slate-50 rounded-[3rem] border-2 border-dashed border-slate-200 text-center">
                                        <LuX className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                                        <p className="text-slate-400 italic font-medium">No students matching "{searchQuery}"</p>
                                    </div>
                                ) : (
                                    filteredStudents.map(s => (
                                        <div
                                            key={s.id}
                                            onClick={() => toggleAttendance(s.id)}
                                            className={`p-6 rounded-[1.8rem] border-2 cursor-pointer transition-all flex items-center justify-between group ${
                                                attendanceData[s.id] 
                                                ? "bg-white border-green-100 shadow-xl shadow-green-50/50" 
                                                        : "bg-slate-50 border-rose-100 opacity-60 grayscale-[0.5]"
                                            }`}
                                        >
                                            <div className="flex items-center gap-5">
                                                <div className={`h-14 w-14 rounded-2xl flex items-center justify-center font-black text-xl transition-all ${attendanceData[s.id] ? "bg-green-600 text-white shadow-xl shadow-green-100" : "bg-slate-300 text-slate-600"
                                                    }`}>
                                                    {s.name?.[0]?.toUpperCase() || "?"}
                                                </div>
                                                <div>
                                                    <div className="font-black text-slate-800 tracking-tight leading-tight group-hover:text-blue-600 transition-colors">{s.name}</div>
                                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-1">Roll: {s.rollNo || "N/A"}</div>
                                                </div>
                                            </div>

                                            <div className={`h-12 w-12 rounded-2xl flex items-center justify-center transition-all border-4 ${attendanceData[s.id] ? "bg-green-50 text-green-600 border-white shadow-sm" : "bg-rose-50 text-rose-600 border-white"
                                                }`}>
                                                {attendanceData[s.id] ? <LuUserCheck className="h-6 w-6" /> : <LuUserX className="h-6 w-6" />}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="pt-12 pb-20 px-4">
                                <button
                                    onClick={submit}
                                    disabled={isSubmitting || !selectedSubjectId}
                                    className="w-full bg-slate-900 hover:bg-black text-white py-8 rounded-[2.5rem] font-black uppercase tracking-[0.5em] text-[10px] transition-all shadow-2xl shadow-slate-200 disabled:opacity-20 flex items-center justify-center gap-6 group hover:-translate-y-1 active:scale-95"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <LuActivity className="h-5 w-5 animate-spin" /> Saving attendance records...
                                        </>
                                    ) : (
                                        <>
                                            <LuCloud className="h-5 w-5 text-blue-400 group-hover:scale-125 transition-transform" /> Confirm & Submit Attendance
                                        </>
                                    )}
                                </button>
                                {!selectedSubjectId && selectedClassId && (
                                    <div className="flex items-center justify-center gap-3 mt-6 animate-bounce">
                                        <LuTriangleAlert className="h-4 w-4 text-rose-500" />
                                        <p className="text-[10px] font-black text-rose-500 uppercase tracking-[0.3em]">
                                            Subject selection required for synchronization
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
