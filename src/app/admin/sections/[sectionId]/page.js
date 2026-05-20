"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { getSectionById, updateSection } from "@/services/section.service";
import { getDepartments } from "@/services/department.service";
import { getCourses } from "@/services/course.service";
import { useRouter, useParams } from "next/navigation";
import Notiflix from "notiflix";
import Link from "next/link";
import { 
    LuArrowLeft,
    LuPencil, 
    LuLayers, 
    LuGraduationCap, 
    LuBuilding2,
    LuActivity,
    LuSave
} from "react-icons/lu";

export default function EditSectionPage() {
    const { user } = useAuth();
    const router = useRouter();
    const params = useParams();
    const sectionId = params.sectionId;

    const [departments, setDepartments] = useState([]);
    const [courses, setCourses] = useState([]);
    const [form, setForm] = useState({
        name: "",
        departmentId: "",
        courseId: "",
    });
    const [isSaving, setIsSaving] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function load() {
            if (!user || !sectionId) return;
            try {
                const [secData, c, d] = await Promise.all([
                    getSectionById(sectionId),
                    getCourses(user.orgId),
                    getDepartments(user.orgId)
                ]);
                
                if (secData) {
                    const course = c.find(item => item.id === secData.courseId);
                    setForm({
                        name: secData.name || "",
                        departmentId: course?.departmentId || "",
                        courseId: secData.courseId || "",
                    });
                }
                setCourses(c);
                setDepartments(d);
            } catch (error) {
                Notiflix.Notify.failure("Failed to sync section details");
            } finally {
                setIsLoading(false);
            }
        }
        load();
    }, [user, sectionId]);

    async function handleUpdate() {
        if (!form.name || !form.courseId) {
            return Notiflix.Notify.warning("Please specify Section Name and Program");
        }
        setIsSaving(true);
        try {
            await updateSection(sectionId, {
                ...form,
                name: form.name.toUpperCase()
            });
            Notiflix.Notify.success("Section Synchronized Successfully");
            router.push("/admin/sections/list");
        } catch (e) {
            Notiflix.Notify.failure("Update Failure: " + e.message);
        } finally {
            setIsSaving(false);
        }
    }

    if (isLoading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Fetching state...</p>
        </div>
    );

    return (
        <div className="container max-w-4xl mx-auto px-6 py-12">
            <header className="mb-12 animate-in fade-in slide-in-from-top-4 duration-700">
                <Link href="/admin/sections/list" className="inline-flex items-center gap-2 text-slate-400 hover:text-indigo-600 font-black uppercase tracking-widest text-[10px] mb-6 transition-colors group">
                    <LuArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" /> Back to Sections
                </Link>
                <div className="flex items-center gap-4 mb-2">
                    <div className="bg-slate-900 h-10 w-10 rounded-2xl flex items-center justify-center shadow-xl shadow-slate-200">
                        <LuPencil className="h-5 w-5 text-indigo-400" />
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Edit Section</h1>
                </div>
                <p className="text-slate-500 font-bold italic ml-14 text-sm">Update the configuration for this academic unit</p>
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
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Section Name</label>
                                <input 
                                    placeholder="e.g. A, B, C" 
                                    className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                    value={form.name} 
                                    onChange={e=>setForm({...form, name: e.target.value})} 
                                />
                            </div>

                            <button 
                                className="w-full bg-slate-900 hover:bg-black text-white py-6 rounded-2xl font-black uppercase tracking-[0.4em] text-[10px] transition-all shadow-2xl shadow-slate-200 flex items-center justify-center gap-4 group active:scale-95 disabled:opacity-50" 
                                onClick={handleUpdate} 
                                disabled={isSaving}
                            >
                                {isSaving ? (
                                    <LuActivity className="h-4 w-4 animate-spin" />
                                ) : (
                                    <>
                                        <LuSave className="h-4 w-4 text-indigo-400 group-hover:scale-125 transition-transform" /> Sync Section Changes
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="md:col-span-4 space-y-6 animate-in fade-in slide-in-from-right-8 duration-1000">
                    <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-200/50">
                        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4">Metadata</h3>
                        <div className="space-y-2">
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">Updating the section name will not automatically update existing students assigned to this section identifier. Please re-sync students if necessary.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
