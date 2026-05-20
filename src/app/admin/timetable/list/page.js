"use client";

import { useState, useEffect } from "react";
import { getAllTimetables, deleteTimetable } from "@/services/timetable.service";
import { getClasses } from "@/services/class.service";
import { getTimetableConfig } from "@/services/settings.service";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import TimetableGrid from "@/components/timetable/timetableGrid";
import Link from "next/link";
import { exportTimetableToPDF } from "@/utils/pdfGenerator";
import Notiflix from "notiflix";
import {
    LuPlus,
    LuShieldCheck,
    LuPrinter,
    LuTrash2,
    LuArchive,
    LuCircleCheck
} from "react-icons/lu";

export default function SavedSchedulesPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [savedSchedules, setSavedSchedules] = useState([]);
    const [classes, setClasses] = useState([]);
    const [viewingSchedule, setViewingSchedule] = useState(null);
    const [config, setConfig] = useState(null);

    async function fetchData() {
        if (!user) return;
        const [schedules, clsData] = await Promise.all([
            getAllTimetables(user.orgId),
            getClasses(user.orgId)
        ]);
        setSavedSchedules(schedules);
        setClasses(clsData);
    }

    async function loadConfig(classYear) {
        const fetched = await getTimetableConfig(user.orgId, classYear || "default");
        setConfig(fetched);
    }

    useEffect(() => {
        if (user) fetchData();
    }, [user]);

    useEffect(() => {
        if (viewingSchedule) {
            const cls = classes.find(c => c.id === viewingSchedule.classId);
            loadConfig(cls?.year);
        }
    }, [viewingSchedule, classes]);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    async function handleDelete(id) {
        Notiflix.Confirm.show(
            'Delete Archive',
            'Are you sure you want to permanently remove this saved schedule? This action cannot be undone.',
            'Yes, Delete',
            'Cancel',
            async () => {
                try {
                    await deleteTimetable(id);
                    Notiflix.Notify.success("Archive record deleted successfully");
                    fetchData();
                    if (viewingSchedule?.id === id) setViewingSchedule(null);
                } catch (error) {
                    Notiflix.Notify.failure("System Error: " + error.message);
                }
            }
        );
    }

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-slate-500 font-black uppercase tracking-widest text-[10px] animate-pulse">Loading saved timetables...</p>
            </div>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-7xl pb-20 px-4">
            <header className="mb-16 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <h1 className="text-6xl font-black text-slate-900 tracking-tight">Schedule Archive</h1>
                    <p className="text-slate-500 font-medium italic mt-2">Manage and review all published academic master blueprints</p>
                </div>
                <Link href="/admin/timetable" className="bg-slate-900 text-white px-10 py-5 rounded-[2rem] text-[10px] font-black uppercase tracking-[0.2em] hover:bg-black hover:-translate-y-1 active:translate-y-0 transition-all shadow-2xl shadow-slate-200 flex items-center gap-3">
                    <LuPlus className="h-4 w-4" /> New Master Build
                </Link>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* List Side */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="flex items-center justify-between px-6 mb-2">
                        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] flex items-center gap-2">
                            <LuArchive className="h-3 w-3" /> Published Blueprints
                        </h3>
                        <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-[10px] font-black">{savedSchedules.length}</span>
                    </div>

                    <div className="space-y-4">
                        {savedSchedules.length === 0 ? (
                            <div className="p-20 text-center bg-white rounded-[3.5rem] border-2 border-dashed border-slate-100 text-slate-300 animate-in fade-in duration-1000">
                                <LuArchive className="h-16 w-16 mx-auto mb-4 opacity-20" />
                                <p className="font-black uppercase tracking-widest text-[10px]">No archives found</p>
                            </div>
                        ) : (
                            savedSchedules.map((s, idx) => {
                                const cls = classes.find(c => c.id === s.classId);
                                const isActive = viewingSchedule?.id === s.id;
                                return (
                                    <div
                                        key={s.id}
                                        className={`group relative p-8 cursor-pointer transition-all duration-500 rounded-[3rem] border-2 animate-in fade-in slide-in-from-left-4 ${isActive ? 'bg-white border-blue-600 shadow-[0_40px_100px_rgba(37,99,235,0.1)] scale-[1.02] z-10' : 'bg-white border-transparent hover:border-slate-100 shadow-sm hover:shadow-xl hover:shadow-slate-200/50'}`}
                                        style={{ animationDelay: `${idx * 100}ms` }}
                                        onClick={() => setViewingSchedule(s)}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div className="flex gap-5">
                                                <div className={`h-14 w-14 rounded-[1.25rem] flex items-center justify-center font-black text-xl transition-all duration-500 ${isActive ? 'bg-blue-600 text-white rotate-3 shadow-lg shadow-blue-200' : 'bg-slate-50 text-slate-300 group-hover:bg-blue-50 group-hover:text-blue-600 group-hover:-rotate-3'}`}>
                                                    {cls?.name ? cls.name[0] : "C"}
                                                </div>
                                                <div>
                                                    <h3 className={`text-lg font-black tracking-tight transition-colors ${isActive ? 'text-blue-600' : 'text-slate-800'}`}>
                                                        {cls?.name || "Unknown Class"}
                                                    </h3>
                                                    <div className="flex items-center gap-3 mt-1.5">
                                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-lg">
                                                            Sec {cls?.section || "A"}
                                                        </span>
                                                        <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest bg-blue-50 px-2.5 py-1 rounded-lg">
                                                            Sem {cls?.semester || 1}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDelete(s.id);
                                                }}
                                                className="h-10 w-10 flex items-center justify-center rounded-2xl bg-white text-slate-300 hover:bg-rose-50 hover:text-rose-600 transition-all opacity-0 group-hover:opacity-100 border border-slate-100 shadow-sm"
                                                title="Delete Archive"
                                            >
                                                <LuTrash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                        <div className="mt-8 pt-5 border-t border-slate-50 flex justify-between items-center">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-slate-200'}`}></div>
                                                <span className="text-[8px] font-black text-slate-300 uppercase tracking-[0.3em]">Master Artifact 1.2</span>
                                            </div>
                                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                                                {s.updatedAt?.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Viewer Side */}
                <div className="lg:col-span-8">
                    {viewingSchedule ? (
                        <div className="animate-in fade-in zoom-in-95 duration-700">
                            <div className="mb-10 p-12 bg-gradient-to-br from-slate-900 to-blue-950 rounded-[4rem] shadow-[0_40px_100px_rgba(0,0,0,0.15)] relative overflow-hidden flex flex-col md:flex-row justify-between items-center text-white border border-white/5 gap-8">
                                <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/20 blur-[120px] -mr-40 -mt-40 rounded-full"></div>
                                <div className="absolute bottom-0 left-0 w-60 h-60 bg-indigo-500/10 blur-[100px] -ml-20 -mb-20 rounded-full"></div>

                                <div className="relative z-10 text-center md:text-left">
                                    <div className="flex items-center justify-center md:justify-start gap-3 mb-4">
                                        <div className="px-4 py-1.5 bg-white/10 backdrop-blur-xl border border-white/10 rounded-full flex items-center gap-2.5">
                                            <LuShieldCheck className="h-3.5 w-3.5 text-green-400" />
                                            <span className="text-[10px] font-black text-blue-200 uppercase tracking-[0.3em]">Verified Master View</span>
                                        </div>
                                    </div>
                                    <h2 className="text-5xl font-black tracking-tight leading-tight mb-2">
                                        {classes.find(c => c.id === viewingSchedule.classId)?.name}
                                    </h2>
                                    <p className="text-blue-300/40 font-black uppercase tracking-[0.4em] text-[10px]">
                                        Institutional Blueprint • 2024-25
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        const cls = classes.find(c => c.id === viewingSchedule.classId);
                                        exportTimetableToPDF(viewingSchedule.schedule, cls?.name || "Class", cls?.section || "A", config);
                                    }}
                                    className="relative z-10 bg-white text-slate-900 px-10 py-5 rounded-[2rem] text-[10px] font-black uppercase tracking-[0.2em] hover:bg-blue-50 hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 transition-all shadow-xl flex items-center gap-3 active:scale-95"
                                >
                                    <LuPrinter className="h-4 w-4 text-blue-600" /> Export Archive PDF
                                </button>
                            </div>

                            <div className="bg-white p-10 rounded-[5rem] shadow-[0_50px_120px_rgba(0,0,0,0.05)] border border-slate-100 relative">
                                <TimetableGrid table={viewingSchedule.schedule} config={config} />

                                {/* Quick Legend */}
                                <div className="mt-12 pt-10 border-t border-slate-50 flex flex-wrap gap-8 justify-center">
                                    <div className="flex items-center gap-3">
                                        <div className="h-3 w-3 rounded-full bg-blue-500 shadow-lg shadow-blue-200"></div>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Theory Session</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="h-3 w-3 rounded-full bg-indigo-500 shadow-lg shadow-indigo-200"></div>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Practical / Lab</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="h-3 w-3 rounded-full bg-slate-200"></div>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Break / Transition</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="h-full min-h-[700px] flex flex-col items-center justify-center bg-white/50 backdrop-blur-sm border-2 border-dashed border-slate-100 rounded-[6rem] p-24 text-center animate-in fade-in duration-1000">
                            <div className="relative mb-12">
                                <div className="absolute inset-0 bg-blue-100 blur-[100px] opacity-40 rounded-full scale-150 animate-pulse"></div>
                                <LuArchive className="h-32 w-32 relative z-10 text-slate-200" />
                            </div>
                            <h3 className="text-4xl font-black text-slate-400 tracking-tight">Archive Selection</h3>
                            <p className="text-slate-400 mt-6 max-w-sm font-medium leading-relaxed">
                                Choose a published blueprint from the repository on the left to initiate the high-fidelity master viewer sequence.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
