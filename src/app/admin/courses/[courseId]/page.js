"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { getCourseById, updateCourse } from "@/services/course.service";
import { getDepartments } from "@/services/department.service";
import { useRouter, useParams } from "next/navigation";
import Notiflix from "notiflix";
import Link from "next/link";
import { 
    LuArrowLeft,
    LuGraduationCap, 
    LuLayers, 
    LuCalendar, 
    LuBookOpen, 
    LuActivity,
    LuSave,
    LuTrash2
} from "react-icons/lu";

export default function EditCoursePage() {
    const { user } = useAuth();
    const router = useRouter();
    const params = useParams();
    const courseId = params.courseId;

    const [depts, setDepts] = useState([]);
    const [form, setForm] = useState({
        name: "",
        departmentId: "",
        durationYears: 3,
        totalSemesters: 6
    });
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        async function load() {
            if (!user || !courseId) return;
            try {
                const [courseData, deptsData] = await Promise.all([
                    getCourseById(courseId),
                    getDepartments(user.orgId)
                ]);
                
                if (courseData) {
                    setForm({
                        name: courseData.name || "",
                        departmentId: courseData.departmentId || "",
                        durationYears: courseData.durationYears || 3,
                        totalSemesters: courseData.totalSemesters || (courseData.durationYears * 2) || 6
                    });
                }
                setDepts(deptsData);
            } catch (error) {
                Notiflix.Notify.failure("Failed to load course details");
            } finally {
                setIsLoading(false);
            }
        }
        load();
    }, [user, courseId]);

    function handleChange(e) {
        const { name, value } = e.target;
        setForm(prev => {
            const updated = { ...prev, [name]: value };
            if (name === "durationYears") {
                updated.totalSemesters = Number(value) * 2;
            }
            return updated;
        });
    }

    async function handleUpdate() {
        if (!form.name || !form.departmentId) {
            return Notiflix.Notify.warning("Please define all program parameters");
        }
        setIsSaving(true);
        try {
            await updateCourse(courseId, {
                ...form,
                durationYears: parseInt(form.durationYears),
                totalSemesters: parseInt(form.totalSemesters),
                updatedAt: new Date()
            });
            Notiflix.Notify.success("Academic Program Synchronized Successfully");
            router.push("/admin/courses");
        } catch (e) {
            Notiflix.Notify.failure("Update Error: " + e.message);
        } finally {
            setIsSaving(false);
        }
    }

    if (isLoading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Fetching course details...</p>
        </div>
    );

    return (
        <div className="container max-w-4xl mx-auto px-6 py-12">
            <header className="mb-12 animate-in fade-in slide-in-from-top-4 duration-700">
                <Link href="/admin/courses" className="inline-flex items-center gap-2 text-slate-400 hover:text-indigo-600 font-black uppercase tracking-widest text-[10px] mb-6 transition-colors group">
                    <LuArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" /> Back to Programs
                </Link>
                <div className="flex items-center gap-4 mb-2">
                    <div className="bg-slate-900 h-10 w-10 rounded-2xl flex items-center justify-center shadow-xl shadow-slate-200">
                        <LuGraduationCap className="h-5 w-5 text-indigo-400" />
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Edit Program</h1>
                </div>
                <p className="text-slate-500 font-bold italic ml-14 text-sm">Update academic parameters and semester configuration</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
                <div className="md:col-span-8 space-y-8 animate-in fade-in slide-in-from-left-8 duration-1000">
                    <div className="bg-white p-10 rounded-[3rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50">
                        <div className="space-y-8">
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Program Identity</label>
                                <input 
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="e.g. B.Sc Computer Science"
                                    className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                />
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Academic Division</label>
                                <div className="relative">
                                    <LuLayers className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300" />
                                    <select 
                                        name="departmentId"
                                        value={form.departmentId}
                                        onChange={handleChange}
                                        className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-sm font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer"
                                    >
                                        <option value="">Select Department</option>
                                        {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Duration (Years)</label>
                                    <div className="relative">
                                        <LuCalendar className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300" />
                                        <input 
                                            name="durationYears"
                                            type="number"
                                            value={form.durationYears}
                                            onChange={handleChange}
                                            className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-sm font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Total Semesters</label>
                                    <div className="relative">
                                        <LuBookOpen className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300" />
                                        <input 
                                            name="totalSemesters"
                                            type="number"
                                            value={form.totalSemesters}
                                            onChange={handleChange}
                                            className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-sm font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={handleUpdate}
                                disabled={isSaving}
                                className="w-full bg-slate-900 hover:bg-black text-white py-6 rounded-2xl font-black uppercase tracking-[0.4em] text-[10px] transition-all shadow-2xl shadow-slate-200 flex items-center justify-center gap-4 group active:scale-95 disabled:opacity-20"
                            >
                                {isSaving ? (
                                    <LuActivity className="h-4 w-4 animate-spin" />
                                ) : (
                                    <>
                                        <LuSave className="h-4 w-4 text-indigo-400 group-hover:scale-125 transition-transform" /> Sync Program Update
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="md:col-span-4 space-y-6 animate-in fade-in slide-in-from-right-8 duration-1000">
                    <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-200/50">
                        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4">Configuration Summary</h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center py-3 border-b border-slate-200/50">
                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Phase Count</span>
                                <span className="text-sm font-black text-slate-900">{form.totalSemesters} Semesters</span>
                            </div>
                            <div className="flex justify-between items-center py-3 border-b border-slate-200/50">
                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Span</span>
                                <span className="text-sm font-black text-slate-900">{form.durationYears} Years</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
