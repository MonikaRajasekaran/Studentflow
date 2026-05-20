"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { getMappingsByFaculty } from "@/services/mapping.service";
import { getSubjects } from "@/services/subject.service";
import { getFacultySchedule } from "@/services/timetable.service";
import { getTimetableConfig } from "@/services/settings.service";
import { getClasses } from "@/services/class.service";
import { getDepartments } from "@/services/department.service";
import Link from "next/link";
import { 
    LuCalendarDays, 
    LuBookOpen, 
    LuUsers, 
    LuClipboardCheck, 
    LuAward, 
    LuClock, 
    LuCalendarClock, 
    LuMessageSquare, 
    LuArrowRight,
    LuActivity
} from "react-icons/lu";

export default function FacultyDashboard() {
    const { user, loading } = useAuth();
    const [assignedSubjects, setAssignedSubjects] = useState([]);
    const [todaySchedule, setTodaySchedule] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [departmentName, setDepartmentName] = useState("General Department");

    const today = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    const d = new Date().getDay();
    const dayIdx = (d + 6) % 7; // Monday = 0, Sunday = 6

    async function loadDashboardData() {
        if (!user) return;
        try {
            const [maps, scheduleData, config, classes, depts] = await Promise.all([
                getMappingsByFaculty(user.orgId, user.id),
                getFacultySchedule(user.orgId, user.id),
                getTimetableConfig(user.orgId),
                getClasses(user.orgId),
                getDepartments(user.orgId)
            ]);

            // Resolve Department Name
            const userDeptId = user.departmentId || user.department;
            if (userDeptId) {
                const foundDept = depts.find(d => d.id === userDeptId);
                if (foundDept) {
                    setDepartmentName(foundDept.name);
                } else if (!userDeptId.includes(" ")) { // If it's not a generic name already
                    setDepartmentName("General Department");
                } else {
                    setDepartmentName(userDeptId); // Legacy fallback
                }
            }

            const subjectIds = [...new Set(maps.map(m => m.subjectId))];
            const allSubs = await getSubjects(user.orgId);
            setAssignedSubjects(allSubs.filter(s => subjectIds.includes(s.id)));

            if (dayIdx < 5 && scheduleData && scheduleData[dayIdx]) {
                const formatted = scheduleData[dayIdx].map(s => {
                    const cls = classes.find(c => c.id === s.classId);
                    return {
                        period: s.slotIndex + 1,
                        time: config.slots[s.slotIndex]?.name || `${s.slotIndex + 1}th Period`,
                        duration: config.slots[s.slotIndex]?.duration || "50",
                        subject: s.name,
                        className: cls ? `${cls.name} (${cls.section})` : s.classId
                    };
                });
                setTodaySchedule(formatted.sort((a, b) => a.period - b.period));
            }
        } catch (error) {
            console.error("Dashboard Load Error:", error);
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        if (user) loadDashboardData();
    }, [user]);

    if (loading || isLoading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-blue-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Initializing Dashboard...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-6xl py-8">
            <header className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <h1 className="text-4xl md:text-5xl mb-2 text-slate-900 font-black tracking-tight">
                        Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">{user.name.split(' ')[0]}</span>
                    </h1>
                    <p className="text-slate-500 font-medium text-sm ml-1 flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-green-500"></span>
                        Faculty Member • {departmentName}
                    </p>
                </div>
                <div className="bg-white border border-slate-100 rounded-[2rem] p-2 pr-6 shadow-xl shadow-slate-200/40 flex items-center gap-4 hover:scale-105 transition-transform duration-500 cursor-default">
                    <div className="bg-blue-50 h-14 w-14 rounded-2xl flex items-center justify-center text-blue-600">
                        <LuCalendarDays className="h-6 w-6" />
                    </div>
                    <div>
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-0.5">Today's Date</div>
                        <div className="text-sm font-black text-slate-800 tracking-tight">{today}</div>
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                {/* Main Content Area */}
                <div className="xl:col-span-8 space-y-8 animate-in fade-in slide-in-from-left-8 duration-700 delay-150">
                    
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="flex items-center gap-3 text-lg font-black text-slate-800 uppercase tracking-widest text-[11px]">
                            <span className="h-8 w-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                                <LuActivity className="h-4 w-4" />
                            </span>
                            Management Portals
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Attendance Portal Card */}
                        <Link href="/faculty/attendance" className="group relative bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/30 hover:shadow-2xl hover:shadow-blue-500/20 hover:-translate-y-2 transition-all duration-500 overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-blue-100 to-transparent rounded-bl-full opacity-50 group-hover:scale-110 transition-transform duration-700"></div>
                            <div className="relative z-10 flex flex-col h-full justify-between">
                                <div>
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/30">
                                            <LuClipboardCheck className="h-6 w-6" />
                                        </div>
                                        <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-[0.2em]">Ongoing</span>
                                    </div>
                                    <h3 className="text-2xl font-black text-slate-900 mb-2 tracking-tight">Mark Attendance</h3>
                                    <p className="text-slate-500 text-sm font-medium leading-relaxed">Record presence and manage daily attendance for your assigned classes seamlessly.</p>
                                </div>
                                <div className="mt-8 flex items-center gap-2 text-blue-600 font-black text-[10px] uppercase tracking-[0.2em]">
                                    Open Portal <LuArrowRight className="h-4 w-4 group-hover:translate-x-2 transition-transform duration-500" />
                                </div>
                            </div>
                        </Link>

                        {/* Marks Portal Card */}
                        <Link href="/faculty/marks" className="group relative bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/30 hover:shadow-2xl hover:shadow-orange-500/20 hover:-translate-y-2 transition-all duration-500 overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-orange-100 to-transparent rounded-bl-full opacity-50 group-hover:scale-110 transition-transform duration-700"></div>
                            <div className="relative z-10 flex flex-col h-full justify-between">
                                <div>
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-orange-500 to-red-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/30">
                                            <LuAward className="h-6 w-6" />
                                        </div>
                                        <span className="bg-orange-50 text-orange-600 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-[0.2em]">Grading Phase</span>
                                    </div>
                                    <h3 className="text-2xl font-black text-slate-900 mb-2 tracking-tight">Internal Marks</h3>
                                    <p className="text-slate-500 text-sm font-medium leading-relaxed">Submit assessment scores, internal marks, and track academic performance.</p>
                                </div>
                                <div className="mt-8 flex items-center gap-2 text-orange-600 font-black text-[10px] uppercase tracking-[0.2em]">
                                    Open Portal <LuArrowRight className="h-4 w-4 group-hover:translate-x-2 transition-transform duration-500" />
                                </div>
                            </div>
                        </Link>
                    </div>

                    <div className="pt-8">
                        <h2 className="flex items-center gap-3 text-lg font-black text-slate-800 uppercase tracking-widest text-[11px] mb-6">
                            <span className="h-8 w-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                                <LuCalendarClock className="h-4 w-4" />
                            </span>
                            Today's Teaching Schedule
                        </h2>
                        
                        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 p-2 overflow-hidden">
                            {todaySchedule.length === 0 ? (
                                <div className="p-16 flex flex-col items-center justify-center text-center">
                                    <div className="h-20 w-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                        <LuClock className="h-8 w-8 text-slate-300" />
                                    </div>
                                    <h3 className="text-lg font-black text-slate-700 mb-1">Clear Schedule</h3>
                                    <p className="text-slate-400 text-sm font-medium">No classes are scheduled for you today.</p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {todaySchedule.map((s, idx) => (
                                        <div key={idx} className="group relative flex items-center gap-6 p-5 rounded-[2rem] hover:bg-slate-50 transition-colors duration-500 border border-transparent hover:border-slate-100">
                                            <div className="flex-shrink-0 relative">
                                                <div className="absolute inset-0 bg-blue-500 rounded-2xl blur-lg opacity-20 group-hover:opacity-40 transition-opacity"></div>
                                                <div className="relative bg-white border border-slate-100 px-5 py-4 rounded-2xl shadow-sm text-center min-w-[110px] transform group-hover:scale-105 transition-transform duration-500">
                                                    <div className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-1">Period {s.period}</div>
                                                    <div className="text-xs font-black text-slate-700">{s.time}</div>
                                                </div>
                                            </div>
                                            
                                            <div className="flex-grow">
                                                <div className="font-black text-slate-900 text-xl tracking-tight mb-1">{s.subject}</div>
                                                <div className="flex items-center gap-2">
                                                    <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-[0.2em] flex items-center gap-1.5">
                                                        <LuUsers className="h-3 w-3" /> Class {s.className}
                                                    </span>
                                                    <span className="text-slate-400 text-[10px] font-bold">• {s.duration} mins</span>
                                                </div>
                                            </div>
                                            
                                            <div className="flex-shrink-0 pr-4">
                                                <div className="h-10 w-10 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500 group-hover:border-blue-100 transition-all duration-500">
                                                    <LuArrowRight className="h-4 w-4" />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Sidebar Setup */}
                <div className="xl:col-span-4 space-y-8 animate-in fade-in slide-in-from-right-8 duration-700 delay-300">
                    
                    <h2 className="flex items-center gap-3 text-lg font-black text-slate-800 uppercase tracking-widest text-[11px] mb-2">
                        <span className="h-8 w-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                            <LuBookOpen className="h-4 w-4" />
                        </span>
                        Academic Overview
                    </h2>

                    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 p-8 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-indigo-50 to-transparent rounded-bl-full opacity-50"></div>
                        
                        <div className="space-y-8 relative z-10">
                            <div className="flex items-center gap-6 p-4 rounded-3xl hover:bg-slate-50 transition-colors">
                                <div className="h-16 w-16 rounded-[1.5rem] bg-indigo-50 text-indigo-600 flex items-center justify-center text-2xl shadow-inner">
                                    <LuBookOpen className="h-6 w-6" />
                                </div>
                                <div>
                                    <div className="text-4xl font-black text-slate-900 tracking-tighter leading-none mb-2">{assignedSubjects.length}</div>
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Assigned Subjects</div>
                                </div>
                            </div>
                            
                            <div className="h-px w-full bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>
                            
                            <div className="flex items-center gap-6 p-4 rounded-3xl hover:bg-slate-50 transition-colors">
                                <div className="h-16 w-16 rounded-[1.5rem] bg-blue-50 text-blue-600 flex items-center justify-center text-2xl shadow-inner">
                                    <LuCalendarClock className="h-6 w-6" />
                                </div>
                                <div>
                                    <div className="text-4xl font-black text-slate-900 tracking-tighter leading-none mb-2">{todaySchedule.length}</div>
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Lectures Today</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Support Card */}
                    <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden group shadow-2xl shadow-slate-900/50">
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                        <div className="absolute -right-8 -bottom-8 bg-blue-500/10 h-40 w-40 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
                        
                        <div className="relative z-10 flex flex-col h-full">
                            <div className="h-12 w-12 bg-white/10 rounded-2xl flex items-center justify-center text-blue-400 mb-6 backdrop-blur-md">
                                <LuMessageSquare className="h-5 w-5" />
                            </div>
                            <h3 className="font-black text-xl mb-3 tracking-tight">Support Center</h3>
                            <p className="text-slate-400 text-sm font-medium mb-8 leading-relaxed">Need schedule adjustments or have academic queries? Contact the admin office directly.</p>
                            
                            <button className="w-full bg-white text-slate-900 hover:bg-blue-50 py-4 rounded-2xl text-[10px] uppercase tracking-[0.2em] font-black transition-all shadow-lg shadow-white/10 flex items-center justify-center gap-2 group/btn">
                                Request Change
                                <LuArrowRight className="h-3 w-3 group-hover/btn:translate-x-1 transition-transform" />
                            </button>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
