"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { addCourse } from "@/services/course.service";
import { getDepartments } from "@/services/department.service";
import { useRouter } from "next/navigation";
import Notiflix from "notiflix";
import Link from "next/link";
import { 
    LuArrowLeft,
    LuPlus, 
    LuGraduationCap, 
    LuLayers, 
    LuCalendar, 
    LuBookOpen, 
    LuActivity,
    LuSave
} from "react-icons/lu";

export default function CreateCoursePage() {
    const { user } = useAuth();
    const router = useRouter();
    const [depts, setDepts] = useState([]);
    const [name, setName] = useState("");
    const [deptId, setDeptId] = useState("");
    const [duration, setDuration] = useState(3);
    const [totalSemesters, setTotalSemesters] = useState(6);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        async function load() {
            if (!user) return;
            const d = await getDepartments(user.orgId);
            setDepts(d);
        }
        load();
    }, [user]);

    useEffect(() => {
        setTotalSemesters(Number(duration) * 2);
    }, [duration]);

    async function handleSave() {
        if (!name || !deptId) {
            return Notiflix.Notify.warning("Please define all program parameters");
        }
        setIsSaving(true);
        try {
            await addCourse({
                name,
                departmentId: deptId,
                durationYears: parseInt(duration),
                totalSemesters: parseInt(totalSemesters),
                orgId: user.orgId,
                createdAt: new Date()
            });
            Notiflix.Notify.success("Academic Program Created Successfully");
            router.push("/admin/courses/list");
        } catch (e) { 
            Notiflix.Notify.failure("Integration Error: " + e.message); 
        } finally { 
            setIsSaving(false); 
        }
    }

    return (
        <div className="container max-w-4xl mx-auto px-6 py-12">
            <header className="mb-12 animate-in fade-in slide-in-from-top-4 duration-700">
                <Link href="/admin/courses/list" className="inline-flex items-center gap-2 text-slate-400 hover:text-indigo-600 font-black uppercase tracking-widest text-[10px] mb-6 transition-colors group">
                    <LuArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" /> Back to Programs
                </Link>
                <div className="flex items-center gap-4 mb-2">
                    <div className="bg-indigo-600 h-10 w-10 rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-200">
                        <LuPlus className="h-5 w-5 text-white" />
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tighter">New Degree Program</h1>
                </div>
                <p className="text-slate-500 font-bold italic ml-14 text-sm">Define a new academic curriculum and lifecycle span</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
                <div className="md:col-span-8 animate-in fade-in slide-in-from-left-8 duration-1000">
                    <div className="bg-white p-12 rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50">
                        <div className="space-y-8">
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Program Name</label>
                                <input 
                                    placeholder="e.g. Bachelor of Computer Applications" 
                                    className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                    value={name} 
                                    onChange={e=>setName(e.target.value)} 
                                />
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Academic Department</label>
                                <div className="relative group">
                                    <LuLayers className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 group-focus-within:text-indigo-500 transition-colors" />
                                    <select 
                                        value={deptId} 
                                        onChange={e=>setDeptId(e.target.value)}
                                        className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-sm font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer"
                                    >
                                        <option value="">Select Department</option>
                                        {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Program Span (Y)</label>
                                    <div className="relative">
                                        <LuCalendar className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300" />
                                        <input 
                                            type="number" 
                                            className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-sm font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                            value={duration} 
                                            onChange={e=>setDuration(e.target.value)} 
                                        />
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Total Semesters</label>
                                    <div className="relative">
                                        <LuBookOpen className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300" />
                                        <input 
                                            type="number" 
                                            className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-sm font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                            value={totalSemesters} 
                                            onChange={e=>setTotalSemesters(e.target.value)} 
                                        />
                                    </div>
                                </div>
                            </div>

                            <button 
                                className="w-full bg-slate-900 hover:bg-black text-white py-6 rounded-2xl font-black uppercase tracking-[0.4em] text-[10px] transition-all shadow-2xl shadow-slate-200 flex items-center justify-center gap-4 group active:scale-95 disabled:opacity-50" 
                                onClick={handleSave} 
                                disabled={isSaving}
                            >
                                {isSaving ? (
                                    <LuActivity className="h-4 w-4 animate-spin" />
                                ) : (
                                    <>
                                        <LuSave className="h-4 w-4 text-indigo-400 group-hover:scale-125 transition-transform" /> Register Academic Program
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="md:col-span-4 space-y-6 animate-in fade-in slide-in-from-right-8 duration-1000">
                    <div className="bg-indigo-600 p-10 rounded-[3rem] text-white shadow-2xl shadow-indigo-100 relative overflow-hidden group">
                        <LuGraduationCap className="absolute -right-6 -top-6 h-32 w-32 opacity-10 group-hover:scale-110 transition-transform duration-700" />
                        <h3 className="text-[10px] font-black uppercase tracking-[0.4em] opacity-60 mb-8 border-b border-white/10 pb-4">Lifecycle Note</h3>
                        <p className="text-sm font-medium leading-relaxed opacity-80">
                            Each degree program defines the promotion boundaries for associated batches. Ensure the semester count aligns with institutional standards.
                        </p>
                        <div className="mt-8 pt-8 border-t border-white/10 flex items-center gap-4">
                            <div className="h-12 w-12 bg-white/10 rounded-2xl flex items-center justify-center font-black">
                                {totalSemesters}
                            </div>
                            <div className="text-[10px] font-black uppercase tracking-widest opacity-60">
                                Promotion Phases
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
