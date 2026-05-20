"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { addSection, getSections } from "@/services/section.service";
import { getDepartments } from "@/services/department.service";
import { getCourses } from "@/services/course.service";
import { useRouter, useSearchParams } from "next/navigation";
import Notiflix from "notiflix";
import Link from "next/link";
import { 
    LuArrowLeft,
    LuPlus, 
    LuLayers, 
    LuGraduationCap, 
    LuBuilding2,
    LuActivity,
    LuSave
} from "react-icons/lu";

export default function CreateSectionPage() {
    const { user } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const preselectedBatchId = searchParams.get("batchId");

    const [departments, setDepartments] = useState([]);
    const [courses, setCourses] = useState([]);
    const [form, setForm] = useState({
        count: 1,
        departmentId: "",
        courseId: "",
    });
    const [isSaving, setIsSaving] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function load() {
            if (!user) return;
            try {
                const [c, d] = await Promise.all([
                    getCourses(user.orgId),
                    getDepartments(user.orgId)
                ]);
                setCourses(c);
                setDepartments(d);
            } catch (error) {
                Notiflix.Notify.failure("Failed to load institutional directory");
            } finally {
                setIsLoading(false);
            }
        }
        load();
    }, [user]);

    async function handleSave() {
        if (!form.count || form.count < 1 || !form.courseId) {
            return Notiflix.Notify.warning("Please specify Section Count, Department and Program");
        }
        setIsSaving(true);
        try {
            const existing = await getSections(user.orgId, form.courseId);
            const existingNames = existing.map(s => s.name);

            const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
            const tasks = [];
            const added = [];

            let found = 0;
            for (let i = 0; i < alphabet.length && found < form.count; i++) {
                if (!existingNames.includes(alphabet[i])) {
                    tasks.push(addSection({
                        name: alphabet[i],
                        courseId: form.courseId,
                        departmentId: form.departmentId,
                        orgId: user.orgId
                    }));
                    added.push(alphabet[i]);
                    found++;
                }
            }

            if (tasks.length > 0) {
                await Promise.all(tasks);
                Notiflix.Notify.success(`Registered sections: ${added.join(", ")}`);
            } else {
                Notiflix.Notify.info("All potential sections already exist for this program");
            }
            router.push("/admin/sections/list");
        } catch (e) {
            Notiflix.Notify.failure("Creation Error: " + e.message);
        } finally {
            setIsSaving(false);
        }
    }

    if (isLoading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Initializing forms...</p>
        </div>
    );

    return (
        <div className="container max-w-4xl mx-auto px-6 py-12">
            <header className="mb-12 animate-in fade-in slide-in-from-top-4 duration-700">
                <Link href="/admin/sections/list" className="inline-flex items-center gap-2 text-slate-400 hover:text-indigo-600 font-black uppercase tracking-widest text-[10px] mb-6 transition-colors group">
                    <LuArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" /> Back to Sections
                </Link>
                <div className="flex items-center gap-4 mb-2">
                    <div className="bg-indigo-600 h-10 w-10 rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-200">
                        <LuPlus className="h-5 w-5 text-white" />
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tighter">New Academic Section</h1>
                </div>
                <p className="text-slate-500 font-bold italic ml-14 text-sm">Create a new division for an existing intake cohort</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
                <div className="md:col-span-8 animate-in fade-in slide-in-from-left-8 duration-1000">
                    <div className="bg-white p-12 rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50">
                        <div className="space-y-8">
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Academic Unit (Department)</label>
                                <div className="relative group">
                                    <LuBuilding2 className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 group-focus-within:text-indigo-500 transition-colors" />
                                    <select 
                                        value={form.departmentId} 
                                        onChange={e=>setForm({...form, departmentId: e.target.value, courseId: ""})}
                                        className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-sm font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer"
                                    >
                                        <option value="">Select Department</option>
                                        {departments.map(d => (
                                            <option key={d.id} value={d.id}>{d.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Degree Program</label>
                                <div className="relative group">
                                    <LuGraduationCap className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 group-focus-within:text-indigo-500 transition-colors" />
                                    <select 
                                        value={form.courseId} 
                                        onChange={e=>setForm({...form, courseId: e.target.value})}
                                        className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-sm font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer disabled:opacity-50"
                                        disabled={!form.departmentId}
                                    >
                                        <option value="">{form.departmentId ? "Select Program" : "Awaiting Department..."}</option>
                                        {courses.filter(c => c.departmentId === form.departmentId).map(c => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Number of Sections</label>
                                <input 
                                    type="number"
                                    min="1"
                                    max="26"
                                    placeholder="e.g. 1, 2, 3" 
                                    className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                    value={form.count} 
                                    onChange={e=>setForm({...form, count: parseInt(e.target.value) || 1})} 
                                />
                                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest ml-4 italic">* Sections will be labeled A, B, C... sequentially</p>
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
                                        <LuSave className="h-4 w-4 text-indigo-400 group-hover:scale-125 transition-transform" /> Register Academic Section
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="md:col-span-4 space-y-6 animate-in fade-in slide-in-from-right-8 duration-1000">
                    <div className="bg-indigo-600 p-10 rounded-[3rem] text-white shadow-2xl shadow-indigo-100 relative overflow-hidden group">
                        <LuLayers className="absolute -right-6 -top-6 h-32 w-32 opacity-10 group-hover:scale-110 transition-transform duration-700" />
                        <h3 className="text-[10px] font-black uppercase tracking-[0.4em] opacity-60 mb-8 border-b border-white/10 pb-4">Program Unit</h3>
                        <p className="text-sm font-medium leading-relaxed opacity-80">
                            Sections defined at the program level are automatically applied to all intake batches of that program.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

