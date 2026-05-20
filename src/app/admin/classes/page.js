"use client";

import { useState, useEffect } from "react";
import { addClass } from "@/services/class.service";
import { getDepartments } from "@/services/department.service";
import { getCourses } from "@/services/course.service";
import { ensureBatchExists } from "@/services/batch.service";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuLayers,
    LuHouse,
    LuChevronLeft,
    LuSave,
    LuActivity,
    LuLayoutGrid,
    LuCirclePlus,
    LuGraduationCap,
    LuCalendar
} from "react-icons/lu";

export default function CreateClassPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [depts, setDepts] = useState([]);
    const [courses, setCourses] = useState([]);
    const [form, setForm] = useState({
        name: "",
        section: "A",
        departmentId: "",
        courseId: "",
        semester: "1",
        startYear: new Date().getFullYear()
    });

    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    useEffect(() => {
        async function loadData() {
            if (user) {
                const [d, c] = await Promise.all([
                    getDepartments(user.orgId),
                    getCourses(user.orgId)
                ]);
                setDepts(d);
                setCourses(c);
            }
        }
        loadData();
    }, [user]);

    async function save() {
        if (!form.departmentId || !form.courseId || !form.startYear) {
            return Notiflix.Notify.warning("Department, Degree Program, and Intake Year are required.");
        }
        setIsSubmitting(true);
        try {
            const course = courses.find(c => c.id === form.courseId);
            const courseName = course?.name || "Program";
            const currentSemester = Number(form.semester || 1);
            
            // 1. Ensure Batch exists for this placement
            const batchId = await ensureBatchExists(user.orgId, {
                courseId: form.courseId,
                departmentId: form.departmentId,
                startYear: Number(form.startYear),
                durationYears: course?.durationYears || 3
            });

            // 2. Derive Class Name & Deterministic ID
            const derivedName = `${courseName} - Sem ${currentSemester} (Sec ${form.section || "A"})`;
            const deterministicId = `${batchId}_sem${currentSemester}_${form.section || "A"}`;

            await addClass({
                name: derivedName,
                section: form.section || "A",
                semester: currentSemester,
                year: Math.ceil(currentSemester / 2),
                departmentId: form.departmentId,
                courseId: form.courseId,
                courseName: courseName,
                batchId: batchId,
                orgId: user.orgId,
                createdAt: new Date()
            }, deterministicId);

            Notiflix.Notify.success("Academic Section Registered Successfully");
            router.push("/admin/classes/list");
        } catch (error) {
            Notiflix.Notify.failure("System Error: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (loading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Loading Class Registration...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="max-w-4xl mx-auto py-12 px-4 pb-32">
            <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <div className="flex items-center gap-4 mb-2">
                        <LuCirclePlus className="h-10 w-10 text-indigo-600" />
                        <h1 className="text-5xl font-black text-slate-900 tracking-tight">New Class</h1>
                    </div>
                    <p className="text-slate-500 font-medium italic ml-14">Define a new academic year and section division</p>
                </div>
                <Link href="/admin/classes/list" className="bg-slate-100 text-slate-600 px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-slate-200 transition-all flex items-center gap-2 active:scale-95 shadow-sm">
                    <LuChevronLeft className="h-3.5 w-3.5" /> Back to List
                </Link>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                <div className="lg:col-span-7 animate-in fade-in slide-in-from-left-8 duration-1000">
                    <div className="bg-white p-10 rounded-[3rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50 space-y-8 relative overflow-hidden group">
                        <LuLayoutGrid className="absolute -right-8 -top-8 h-32 w-32 text-indigo-600 opacity-5 group-hover:rotate-12 transition-transform duration-700" />

                        {/* Department Affiliation */}
                        <div className="space-y-3 relative z-10">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                <LuHouse className="h-3 w-3 text-indigo-500" /> Department Affiliation
                            </label>
                            <select
                                className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer"
                                value={form.departmentId}
                                onChange={(e) => setForm({ ...form, departmentId: e.target.value, courseId: "" })}
                            >
                                <option value="">Select Institutional Division</option>
                                {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>
                        </div>

                        {/* Degree Program */}
                        <div className="space-y-3 relative z-10">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                <LuGraduationCap className="h-3 w-3 text-indigo-500" /> Degree Program
                            </label>
                            <select
                                className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer disabled:opacity-50"
                                value={form.courseId}
                                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                                disabled={!form.departmentId}
                            >
                                <option value="">Select Academic Program</option>
                                {courses.filter(c => c.departmentId === form.departmentId).map(c => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-8 relative z-10">
                            {/* Intake Year */}
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                    <LuCalendar className="h-3 w-3 text-indigo-500" /> Intake Year
                                </label>
                                <input
                                    type="number"
                                    className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                    placeholder="e.g. 2024"
                                    value={form.startYear}
                                    onChange={(e) => setForm({ ...form, startYear: e.target.value })}
                                />
                            </div>
                            {/* Semester */}
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                    <LuLayers className="h-3 w-3 text-indigo-500" /> Semester
                                </label>
                                <select
                                    className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer"
                                    value={form.semester}
                                    onChange={(e) => setForm({ ...form, semester: e.target.value })}
                                >
                                    {[1, 2, 3, 4, 5, 6, 7, 8].map(n => <option key={n} value={n}>Semester {n}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-8 relative z-10">
                            {/* Section */}
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                    <LuActivity className="h-3 w-3 text-indigo-500" /> Section
                                </label>
                                <input
                                    className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 placeholder:text-slate-300 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none text-center"
                                    placeholder="A, B, C..."
                                    value={form.section}
                                    onChange={(e) => setForm({ ...form, section: e.target.value })}
                                />
                            </div>

                            {/* Class Designation Preview */}
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                    <LuLayoutGrid className="h-3 w-3 text-indigo-500" /> Designation Preview
                                </label>
                                <div className="w-full bg-indigo-50/30 border border-indigo-100 rounded-2xl px-6 py-5 text-sm font-black text-indigo-900 overflow-hidden text-ellipsis whitespace-nowrap">
                                    {courses.find(c => c.id === form.courseId)?.name || "Program"} - Sem {form.semester || 1} (Sec {form.section || "A"})
                                </div>
                            </div>
                        </div>


                        <div className="pt-6 relative z-10">
                            <button
                                onClick={save}
                                disabled={isSubmitting}
                                className="w-full bg-slate-900 hover:bg-black text-white py-6 rounded-3xl font-black uppercase tracking-[0.4em] text-[10px] shadow-2xl shadow-slate-200 transition-all hover:-translate-y-1 active:scale-95 disabled:opacity-30 disabled:active:scale-100 flex items-center justify-center gap-4 group"
                            >
                                {isSubmitting ? (
                                    <>
                                        <LuActivity className="h-4 w-4 animate-spin" /> Saving changes...
                                    </>
                                ) : (
                                    <>
                                        <LuSave className="h-4 w-4 text-indigo-400 group-hover:scale-125 transition-transform" /> Register Class
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                <aside className="lg:col-span-5 space-y-8 animate-in fade-in slide-in-from-right-8 duration-1000">
                    <div className="bg-indigo-600 p-10 rounded-[3rem] text-white shadow-2xl shadow-indigo-200 overflow-hidden relative group">
                        <LuActivity className="absolute -right-4 -top-4 h-24 w-24 text-white opacity-10 group-hover:scale-110 transition-transform duration-700" />
                        <h3 className="text-xl font-black mb-4 tracking-tight">Academic Notice</h3>
                        <p className="text-indigo-100 text-sm font-medium leading-relaxed opacity-80 italic">
                            Classes are the primary containers for organizing students. After creation, you can enroll students and map subjects to this specific year and section.
                        </p>
                    </div>

                    <div className="bg-slate-50 p-10 rounded-[3rem] border border-slate-100 flex flex-col items-center justify-center text-center">
                        <div className="h-16 w-16 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm mb-6">
                            <LuLayoutGrid className="h-8 w-8" />
                        </div>
                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">Institutional Classes</p>
                        <p className="text-slate-500 text-sm mt-3 font-medium">Academic divisions help in organizing the institutional workflow.</p>
                    </div>
                </aside>
            </div>
        </div>
    );
}
