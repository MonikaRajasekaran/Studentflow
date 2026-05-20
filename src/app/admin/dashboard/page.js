"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/authProvider";
import { getAdminStats } from "@/services/stats.service";
import { Skeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { debugLog } from "@/utils/debugLog";
import {
    LuUsers,
    LuBookOpen,
    LuLayers,
    LuCalendar,
    LuActivity,
    LuZap,
    LuRocket,
    LuLayoutGrid,
    LuShieldCheck,
    LuSettings
} from "react-icons/lu";

export default function AdminDashboard() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [stats, setStats] = useState({ students: 0, faculty: 0, classes: 0, subjects: 0 });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !user) router.push("/");
    }, [user, authLoading, router]);

    async function loadStats() {
        if (!user) return;
        try {
            const data = await getAdminStats(user.orgId);
            setStats(data);
        } catch (error) {
            debugLog.error('Admin Stats', error);
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        if (user) loadStats();
    }, [user]);

    if (authLoading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Opening your workspace...</p>
        </div>
    );
    if (!user) return null;

    const cards = [
        { name: "Departments", href: "/admin/departments/list", icon: <LuLayers />, color: "bg-blue-500", desc: "Departments" },
        { name: "Batches", href: "/admin/batches", icon: <LuActivity />, color: "bg-indigo-500", desc: "Batches" },
        { name: "Classes", href: "/admin/classes/list", icon: <LuLayoutGrid />, color: "bg-emerald-500", desc: "Classes" },
        { name: "Subjects", href: "/admin/subjects/list", icon: <LuBookOpen />, color: "bg-amber-500", desc: "Subjects" },
        { name: "Faculty", href: "/admin/faculty/list", icon: <LuUsers />, color: "bg-rose-500", desc: "Faculty" },
        { name: "Timetable", href: "/admin/timetable", icon: <LuCalendar />, color: "bg-violet-500", desc: "Timetable" },
    ];

    return (
        <div className="max-w-7xl mx-auto space-y-12 py-12 px-4 pb-32">
            <header className="animate-in fade-in slide-in-from-top-4 duration-700">
                <div className="flex items-center gap-4 mb-4">
                    <span className="h-1.5 w-12 bg-slate-900 rounded-full"></span>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Admin Dashboard</span>
                </div>
                <h1 className="text-7xl font-black text-slate-900 tracking-tight mb-3">Welcome, {user.name}</h1>
                <p className="text-slate-500 font-medium italic ml-1 flex items-center gap-2">
                    Architecting <span className="text-slate-900 font-black not-italic px-3 py-1 bg-slate-100 rounded-xl">{user.orgId}</span> Infrastructure
                </p>
            </header>

            {/* Metrics Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
                {[
                    { label: "Total Students", value: stats.students, icon: <LuUsers />, color: "text-blue-600", bg: "bg-blue-50" },
                    { label: "Total Faculty", value: stats.faculty, icon: <LuUsers />, color: "text-emerald-600", bg: "bg-emerald-50" },
                    { label: "Total Classes", value: stats.classes, icon: <LuLayers />, color: "text-amber-600", bg: "bg-amber-50" },
                    { label: "Total Subjects", value: stats.subjects, icon: <LuBookOpen />, color: "text-rose-600", bg: "bg-rose-50" }
                ].map((stat, i) => (
                    <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-100/50 shadow-[0_20px_50px_rgba(0,0,0,0.02)] hover:shadow-[0_30px_80px_rgba(0,0,0,0.06)] hover:-translate-y-2 transition-all duration-500 group">
                        <div className={`h-16 w-16 rounded-[1.5rem] ${stat.bg} flex items-center justify-center text-3xl ${stat.color} group-hover:scale-110 transition-transform duration-500 shadow-sm shadow-slate-100`}>
                            {stat.icon}
                        </div>
                        <div className="mt-8">
                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">{stat.label}</div>
                            {isLoading ? (
                                <Skeleton width="60%" height="32px" className="mt-2" />
                            ) : (
                                <div className="text-4xl font-black text-slate-900 tracking-tighter">{stat.value}</div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Main Management Grid */}
                <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-left-8 duration-1000">
                    {cards.map((card, i) => (
                        <Link key={i} href={card.href} className="bg-white p-10 rounded-[3rem] border border-slate-100/50 shadow-[0_30px_70px_rgba(0,0,0,0.03)] hover:shadow-[0_40px_100px_rgba(0,0,0,0.08)] hover:-translate-y-2 transition-all duration-500 group relative overflow-hidden">
                            <div className={`absolute top-0 right-0 w-32 h-32 ${card.color} opacity-0 group-hover:opacity-10 transition-all -mr-12 -mt-12 rounded-full blur-2xl`}></div>
                            <div className="flex items-center gap-6 mb-8">
                                <div className={`h-16 w-16 rounded-[1.25rem] ${card.color} text-white flex items-center justify-center text-2xl shadow-xl shadow-blue-900/10 group-hover:scale-110 transition-transform`}>
                                    {card.icon}
                                </div>
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight">{card.name}</h3>
                            </div>
                            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em] ml-1">{card.desc}</p>
                            <div className="mt-10 flex items-center gap-3 text-slate-900 font-black text-[9px] uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                                Manage {card.name} <LuRocket className="h-3.5 w-3.5 text-indigo-500 animate-pulse" />
                            </div>
                        </Link>
                    ))}
                </div>

                {/* Right Sidebar - Quick Actions */}
                <div className="lg:col-span-4 space-y-8 animate-in fade-in slide-in-from-right-8 duration-1000">
                    <div className="bg-slate-900 text-white p-12 rounded-[4rem] shadow-[0_40px_120px_rgba(0,0,0,0.15)] overflow-hidden relative group">
                        <LuZap className="absolute -right-8 -top-8 h-48 w-48 text-blue-500 opacity-10 group-hover:rotate-12 transition-transform duration-1000" />
                        <h3 className="text-3xl font-black mb-10 tracking-tight relative z-10">Admin Hub</h3>
                        <div className="space-y-4 relative z-10">
                            <Link href="/admin/timetable" className="flex items-center justify-between p-6 bg-white/5 hover:bg-white/10 rounded-3xl border border-white/5 transition-all group/btn">
                                <div className="flex items-center gap-6">
                                    <div className="h-10 w-10 bg-blue-500/20 rounded-xl flex items-center justify-center text-blue-400">
                                        <LuCalendar className="h-5 w-5" />
                                    </div>
                                    <span className="text-sm font-black uppercase tracking-widest">Build Timetable</span>
                                </div>
                                <LuRocket className="h-4 w-4 opacity-0 group-hover/btn:opacity-100 transition-all translate-x-4 group-hover/btn:translate-x-0" />
                            </Link>
                            <Link href="/admin/batches" className="flex items-center justify-between p-6 bg-white/5 hover:bg-white/10 rounded-3xl border border-white/5 transition-all group/btn">
                                <div className="flex items-center gap-6">
                                    <div className="h-10 w-10 bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400">
                                        <LuActivity className="h-5 w-5" />
                                    </div>
                                    <span className="text-sm font-black uppercase tracking-widest">Manage Batches</span>
                                </div>
                                <LuRocket className="h-4 w-4 opacity-0 group-hover/btn:opacity-100 transition-all translate-x-4 group-hover/btn:translate-x-0" />
                            </Link>
                            <Link href="/admin/mapping/list" className="flex items-center justify-between p-6 bg-white/5 hover:bg-white/10 rounded-3xl border border-white/5 transition-all group/btn">
                                <div className="flex items-center gap-6">
                                    <div className="h-10 w-10 bg-amber-500/20 rounded-xl flex items-center justify-center text-amber-400">
                                        <LuSettings className="h-5 w-5" />
                                    </div>
                                    <span className="text-sm font-black uppercase tracking-widest">Manage Mappings</span>
                                </div>
                                <LuRocket className="h-4 w-4 opacity-0 group-hover/btn:opacity-100 transition-all translate-x-4 group-hover/btn:translate-x-0" />
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
