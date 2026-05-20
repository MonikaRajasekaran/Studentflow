"use client";

import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/providers/authProvider";
import { getTimetableByClass } from "@/services/timetable.service";
import { getTimetableConfig, getAcademicSettings } from "@/services/settings.service";
import { db } from "@/library/firebase";
import { collection, query, where, getDocs, doc, getDoc, orderBy, limit } from "firebase/firestore";
import { 
    LuActivity, 
    LuUser, 
    LuBookOpen, 
    LuGraduationCap, 
    LuCalendar, 
    LuCoffee, 
    LuMegaphone, 
    LuFingerprint,
    LuClock,
    LuChartBar
} from "react-icons/lu";

import { DashboardSkeleton } from "@/components/common/Skeleton";
import Link from "next/link";

export default function StudentDashboard() {
    const { user, loading: authLoading } = useAuth();
    const [schedule, setSchedule] = useState([]);
    const [config, setConfig] = useState(null);
    const [attendanceStats, setAttendanceStats] = useState([]);
    const [notices, setNotices] = useState([]);
    const [isLoadingNotices, setIsLoadingNotices] = useState(true);

    useEffect(() => {
        if (!user || !user.orgId) return;

        const fetchNotices = async () => {
            try {
                const q = query(
                    collection(db, 'notices'),
                    where('orgId', '==', user.orgId),
                    orderBy('createdAt', 'desc'),
                    limit(3)
                );
                const snapshot = await getDocs(q);
                const noticeList = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                setNotices(noticeList);
            } catch (err) {
                console.warn("Notice Board Access Restricted:", err.message);
                setNotices([]);
            } finally {
                setIsLoadingNotices(false);
            }
        };

        fetchNotices();
    }, [user]);

    const [isLoading, setIsLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [classInfo, setClassInfo] = useState({});
    const [academicSettings, setAcademicSettings] = useState(null);

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);

    const d = new Date().getDay();
    const dayIdx = (d + 6) % 7; // Monday = 0, Sunday = 6
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    async function loadStudentData() {
        if (!user || !user.classId) return;
        try {
            const classRef = doc(db, "classes", user.classId);
            const classSnap = await getDoc(classRef);
            if (!classSnap.exists()) return;
            
            const classData = classSnap.data();
            const updates = { ...classData };

            // Establish Connectivity: Fetch Course & Dept in parallel
            const [tt, conf, courseSnap] = await Promise.all([
                getTimetableByClass(user.orgId, user.classId),
                getTimetableConfig(user.orgId, classData.year || "default"),
                classData.courseId ? getDoc(doc(db, "courses", classData.courseId)) : Promise.resolve(null)
            ]);
            
            if (conf) setConfig(conf);
            if (tt?.schedule?.[dayIdx]) setSchedule(tt.schedule[dayIdx]);
            
            if (courseSnap?.exists()) {
                const courseData = courseSnap.data();
                updates.courseName = courseData.name;
                // Deep connectivity check for department
                const resolvedDeptId = updates.deptId || updates.departmentId || courseData.deptId || courseData.departmentId;
                if (resolvedDeptId) {
                    const dSnap = await getDoc(doc(db, "departments", resolvedDeptId));
                    if (dSnap?.exists()) updates.deptName = dSnap.data().name;
                }
                const dSnap = await getDoc(doc(db, "departments", resolvedDeptId));
                if (dSnap?.exists()) updates.deptName = dSnap.data().name;
            }

            // Fetch Academic Settings
            const acadSettings = await getAcademicSettings(user.orgId);
            setAcademicSettings(acadSettings);

            // Dynamic Semester Logic
            const startYear = classData.startYear || classData.batchStartYear;
            if (startYear && acadSettings) {
                const currentYear = (acadSettings.academicYear - startYear) + 1;
                const currentSemester = ((currentYear - 1) * 2) + acadSettings.semesterInYear;
                updates.dynamicSemester = currentSemester;
            }

            setClassInfo(updates);

            // Independent Attendance Fetch
            try {
                const attendanceSnap = await getDocs(query(
                    collection(db, "attendance"), 
                    where("orgId", "==", user.orgId),
                    where("studentUid", "==", user.id),
                    where("batchId", "==", classData.batchId),
                    where("semester", "==", classData.semester)
                ));

                const logs = attendanceSnap.docs.map(d => d.data());
                const subjects = [...new Set(logs.map(l => l.subjectId))];
                const stats = subjects.map(sid => {
                    const subLogs = logs.filter(l => l.subjectId === sid);
                    const present = subLogs.filter(l => l.isPresent).length;
                    return {
                        name: subLogs[0].subjectName || "Subject",
                        val: Math.round((present / subLogs.length) * 100)
                    };
                });
                setAttendanceStats(stats);
            } catch (err) {
                console.warn("Attendance Access Restricted:", err.message);
                setAttendanceStats([]);
            }

        } catch (error) {
            console.error("Dashboard Load Error:", error);
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        if (user) loadStudentData();
    }, [user]);

    // --- Performance Optimizations ---
    const totalAttendance = useMemo(() => {
        if (attendanceStats.length === 0) return 0;
        return Math.round(attendanceStats.reduce((acc, s) => acc + s.val, 0) / attendanceStats.length);
    }, [attendanceStats]);

    const timeSlots = useMemo(() => {
        if (!config || !config.startTime) return [];
        let runningTime = new Date();
        const [h, m] = config.startTime.split(':');
        runningTime.setHours(parseInt(h), parseInt(m), 0, 0);

        return config.slots.map((slot) => {
            const start = new Date(runningTime);
            const duration = slot.duration || config.sessionDuration || 50;
            runningTime.setMinutes(runningTime.getMinutes() + duration);
            const end = new Date(runningTime);
            return { start, end, duration };
        });
    }, [config]);

    if (authLoading || isLoading) return <DashboardSkeleton />;
    if (!user) return null;

    const currentSessionIdx = timeSlots.findIndex(slot => currentTime >= slot.start && currentTime <= slot.end);
    const nextSessionIdx = timeSlots.findIndex(slot => currentTime < slot.start);
    const activeSlot = currentSessionIdx !== -1 ? schedule[currentSessionIdx] : null;
    const nextSlot = nextSessionIdx !== -1 ? schedule[nextSessionIdx] : null;

    return (
        <div className="min-h-screen bg-[#f8fafc] pb-12 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[400px] bg-gradient-to-b from-blue-50/50 to-transparent pointer-events-none"></div>
            <div className="absolute top-[5%] -left-[5%] w-[25%] h-[25%] bg-blue-100/20 blur-[100px] rounded-full pointer-events-none"></div>

            <div className="container-fluid relative z-10 px-10 mt-4">
                {(activeSlot || nextSlot) && (
                    <div className="mb-6 animate-in fade-in slide-in-from-top-4 duration-700">
                        <div className="bg-slate-900 rounded-[10px] p-1 flex flex-col md:flex-row items-center gap-1 shadow-lg shadow-slate-200/50">
                            <div className="flex items-center gap-3 px-4 py-2.5 bg-white/10 rounded-[1.25rem] w-full md:w-auto">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                </span>
                                <span className="text-[8px] font-black text-white uppercase tracking-[0.2em]">
                                    {activeSlot ? "In Session" : "Next Up"}
                                </span>
                            </div>
                            <div className="flex-1 px-4 py-2.5 text-center md:text-left">
                                <h2 className="text-white text-sm font-medium tracking-tight">
                                    {activeSlot ? activeSlot.name : nextSlot.name}
                                    <span className="mx-2 opacity-20 text-white/50 font-normal">|</span>
                                    <span className="text-blue-400 text-[10px] font-bold uppercase tracking-widest">
                                        {activeSlot ? (activeSlot.facultyName || "Ongoing") : `at ${timeSlots[nextSessionIdx].start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                                    </span>
                                </h2>
                            </div>
                            <Link href="/student/vault" className="w-full md:w-auto">
                                <button className="bg-slate-900 text-white px-5 py-2.5 rounded-[1.25rem] text-[8px] font-black uppercase w-full hover:bg-slate-800 transition-colors">
                                    View Syllabus
                                </button>
                            </Link>
                        </div>
                    </div>
                )}

                <header className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-6">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1.5">
                            <span className="h-1 w-1 rounded-full bg-blue-600"></span>
                            <span className="text-[8px] font-black text-blue-600 uppercase tracking-[0.2em]">Student Portal v2.2</span>
                        </div>
                        <h1 className="mb-2 text-slate-900 font-black text-5xl tracking-tight leading-none">
                            Welcome, <span className="text-blue-600">{user.name.split(' ')[0]}</span>
                        </h1>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-slate-400 font-bold text-sm">
                            <span className="flex items-center gap-2">🆔 {user.rollNo || user.studentId || "N/A"}</span>
                            <span className="h-1 w-1 bg-slate-300 rounded-full"></span>
                            <span className="flex items-center gap-2 text-blue-600/80">
                                📚 {classInfo.courseName || "General Course"} 
                                <span className="mx-2 opacity-30">|</span> 
                                {classInfo.deptName && <><span className="mr-2">{classInfo.deptName}</span><span className="mx-2 opacity-30">|</span></>}
                                Sec {classInfo.section || "A"} 
                                <span className="mx-2 opacity-30">|</span> 
                                Sem {classInfo.dynamicSemester || classInfo.semester || "1"}
                            </span>
                        </div>
                    </div>

                    <div className="relative group">
                        <div className="absolute inset-0 bg-blue-600/5 blur-xl rounded-full group-hover:bg-blue-600/10 transition-all"></div>
                        <div className="relative bg-white/80 backdrop-blur-xl border border-white rounded-[1.5rem] px-6 py-4 shadow-xl shadow-slate-200/30 flex items-center gap-6">
                            <div>
                                <div className="text-[8px] font-black text-slate-400 uppercase tracking-[0.1em] mb-0.5">Average</div>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-3xl font-black text-slate-900 tracking-tighter">
                                        {attendanceStats.length > 0 ? totalAttendance : '0'}
                                    </span>
                                    <span className="text-lg font-black text-blue-600">%</span>
                                </div>
                            </div>
                            <div className="h-10 w-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-xl text-white shadow-lg shadow-blue-100 rotate-3 group-hover:rotate-0 transition-transform">
                                🎓
                            </div>
                        </div>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-8 space-y-6">
                        <section className="bg-white border border-slate-100 rounded-[10px] p-6 shadow-sm">
                            <div className="flex items-center justify-between mb-6">
                                <div className="space-y-0.5">
                                    <h2 className="text-xl font-black text-slate-900 tracking-tight">Today's Sessions</h2>
                                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.1em]">{today}</p>
                                </div>
                                <div className="flex gap-1.5">
                                    <button className="h-7 w-7 bg-slate-50 text-slate-400 rounded-lg flex items-center justify-center hover:bg-slate-100 transition-all text-xs border border-slate-100">🔔</button>
                                    <button className="h-7 w-7 bg-slate-50 text-slate-400 rounded-lg flex items-center justify-center hover:bg-slate-100 transition-all text-xs border border-slate-100">⚙️</button>
                                </div>
                            </div>

                            <div className="max-h-[360px] overflow-y-auto pr-2 custom-scrollbar">
                                <div className="space-y-2">
                                    {schedule.length === 0 ? (
                                        <div className="p-10 text-center bg-slate-50/50 rounded-[10px] border-2 border-dashed border-slate-200">
                                            <div className="text-4xl mb-3">☕</div>
                                            <p className="text-slate-500 font-bold text-sm mb-1 italic">No active classes today.</p>
                                            <p className="text-[10px] text-slate-400 font-medium">Enjoy your break or catch up on reading!</p>
                                        </div>
                                    ) : (
                                        schedule.map((slot, i) => {
                                            if (!slot) return null;
                                            const timeInfo = timeSlots[i] || { start: new Date(), end: new Date(), duration: 50 };
                                            const isFinished = currentTime > timeInfo.end;
                                            const isOngoing = currentSessionIdx === i;
                                            const nameLower = slot.name?.toLowerCase() || "";
                                            const isBreak = slot.type === 'break' || nameLower.includes('break') || nameLower.includes('lunch');

                                            return (
                                                <div key={i} className={`group relative flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-[10px] border transition-all duration-300 ${isOngoing ? 'bg-slate-900 border-slate-900 shadow-xl' : isFinished ? 'bg-slate-50/50 border-transparent opacity-60' : 'bg-white border-slate-100 hover:border-blue-100'}`}>
                                                    <div className="flex items-center gap-5">
                                                        <div className={`text-center min-w-[55px] ${isOngoing ? 'text-white' : 'text-slate-400'}`}>
                                                            <div className="text-[7px] font-black uppercase tracking-[0.1em] mb-0.5 opacity-60">
                                                                {timeInfo.start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                            </div>
                                                            <div className={`text-[10px] font-black ${isOngoing ? 'text-white' : 'text-slate-900'}`}>
                                                                {timeInfo.duration}m
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <h3 className={`text-base font-black mb-0.5 tracking-tight ${isOngoing ? 'text-white' : isBreak ? 'text-slate-400' : 'text-slate-900'}`}>
                                                                {slot.name}
                                                            </h3>
                                                            <p className={`text-[10px] font-bold ${isOngoing ? 'text-blue-300' : 'text-slate-400'}`}>
                                                                {isBreak ? "Refueling Time" : (slot.facultyName || "Visiting Professor")}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex">
                                                        {isOngoing ? (
                                                            <span className="px-3 py-1 rounded-full bg-blue-600 text-white text-[8px] font-black uppercase tracking-widest animate-pulse">
                                                                Ongoing
                                                            </span>
                                                        ) : isFinished ? (
                                                            <span className="text-[8px] font-black uppercase tracking-widest text-slate-300">Done</span>
                                                        ) : (
                                                            <span className={`text-[8px] font-black uppercase tracking-widest ${isBreak ? 'text-slate-300' : 'text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity'}`}>Next</span>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </section>
                    </div>

                    <div className="lg:col-span-4 space-y-6">
                        <section>
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-black text-slate-900 tracking-tight">Academic Health</h2>
                                <span className="text-[8px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full uppercase tracking-widest">Live</span>
                            </div>

                            <div className="bg-white border border-slate-100 shadow-sm p-5 rounded-[10px] space-y-6">
                                {attendanceStats.length === 0 ? (
                                    <div className="text-center py-4 opacity-30 italic font-bold text-[10px]">No data logged.</div>
                                ) : (
                                    attendanceStats.map((s) => {
                                        const isLow = s.val < 75;
                                        return (
                                            <div key={s.name} className="space-y-2">
                                                <div className="flex justify-between items-end">
                                                    <div className="space-y-0.5">
                                                        <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-tight leading-tight max-w-[140px] truncate">{s.name}</h4>
                                                        {isLow ? (
                                                            <div className="flex items-center gap-1 text-[7px] font-black text-rose-500 uppercase tracking-widest">
                                                                <span className="h-1 w-1 bg-rose-500 rounded-full animate-ping"></span>
                                                                Need {s.classesNeeded} more
                                                            </div>
                                                        ) : (
                                                            <span className="text-[7px] font-black text-emerald-500 uppercase tracking-widest">On Track</span>
                                                        )}
                                                    </div>
                                                    <div className="text-right">
                                                        <span className={`text-lg font-black tracking-tighter ${isLow ? "text-rose-500" : "text-blue-600"}`}>
                                                            {s.val}%
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="h-1 w-full bg-slate-50 rounded-full overflow-hidden border border-slate-100 relative shadow-inner">
                                                    <div
                                                        className={`h-full transition-all duration-1000 rounded-full ${isLow ? 'bg-gradient-to-r from-rose-400 to-rose-600' : 'bg-gradient-to-r from-blue-500 to-indigo-600'}`}
                                                        style={{ width: `${s.val}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </section>

                        <div className="bg-slate-900 rounded-[10px] p-6 text-white relative overflow-hidden shadow-lg border border-white/5">
                            <div className="absolute -top-6 -right-6 text-[6rem] opacity-5 rotate-12 pointer-events-none">📣</div>
                            <div className="relative z-10">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="h-8 w-8 bg-white/10 rounded-lg flex items-center justify-center text-lg border border-white/10">📣</div>
                                    <span className="text-[7px] font-black text-blue-400 uppercase tracking-[0.2em] bg-blue-400/10 px-2 py-0.5 rounded-full border border-blue-400/20">Campus Feed</span>
                                </div>
                                <h3 className="font-black text-xl mb-4 tracking-tight leading-tight">Campus Notices</h3>

                                <div className="space-y-4 mb-6">
                                    {isLoadingNotices ? (
                                        <div className="animate-pulse space-y-2">
                                            <div className="h-3 bg-white/5 rounded w-3/4"></div>
                                            <div className="h-2 bg-white/5 rounded w-1/2"></div>
                                        </div>
                                    ) : notices.length === 0 ? (
                                        <p className="text-slate-400 text-[10px] italic">No active announcements.</p>
                                    ) : (
                                        notices.map(notice => (
                                            <div key={notice.id} className="border-l-2 border-blue-500/50 pl-3 py-0.5">
                                                <h4 className="text-[11px] font-bold text-white mb-0.5">{notice.title}</h4>
                                                <p className="text-[9px] text-slate-400 line-clamp-2 leading-relaxed">{notice.content}</p>
                                            </div>
                                        ))
                                    )}
                                </div>

                                <Link href="/student/vault" className="block w-full">
                                    <button className="w-full bg-slate-800 text-white font-black uppercase tracking-[0.1em] text-[8px] py-3.5 rounded-xl hover:bg-slate-700 transition-all active:scale-95 border border-white/10">
                                        Open Document Vault
                                    </button>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
