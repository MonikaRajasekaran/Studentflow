"use client";

import { useState, useEffect, use } from "react";
import { getSubjectById, updateSubject } from "@/services/subject.service";
import { getCourses } from "@/services/course.service";
import { getDepartments } from "@/services/department.service";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuBookOpen,
    LuLayers,
    LuClock,
    LuGraduationCap,
    LuSave,
    LuX,
    LuActivity,
    LuLayoutGrid,
    LuChevronLeft,
    LuShieldCheck,
    LuBuilding2,
    LuCircleCheck
} from "react-icons/lu";

export default function ManageSubjectPage({ params }) {
    const { subjectId } = use(params);
    const { user, loading } = useAuth();
    const router = useRouter();
    const [name, setName] = useState("");
    const [units, setUnits] = useState(5);
    const [courseId, setCourseId] = useState("");
    const [semester, setSemester] = useState(1);
    const [courses, setCourses] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingSubject, setIsLoadingSubject] = useState(true);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    useEffect(() => {
        async function fetchData() {
            if (!user || !subjectId) return;
            const [sub, courseData, deptData] = await Promise.all([
                getSubjectById(subjectId),
                getCourses(user.orgId),
                getDepartments(user.orgId)
            ]);

            if (sub) {
                setName(sub.subjectName || "");
                setUnits(sub.weeklyPeriods || 4);
                setCourseId(sub.courseId || "");
                setSemester(sub.semester || 1);
            }

            setCourses(courseData);
            setDepartments(deptData);
            setIsLoadingSubject(false);
        }
        fetchData();
    }, [user, subjectId]);

    async function handleUpdate() {
        if (!name || !courseId) {
            Notiflix.Notify.warning("Registry mismatch: Subject name and academic program are mandatory.");
            return;
        }
        setIsSubmitting(true);
        try {
            await updateSubject(subjectId, {
                subjectName: name,
                weeklyPeriods: parseInt(units),
                courseId: courseId,
                semester: parseInt(semester),
                updatedAt: new Date()
            });
            Notiflix.Notify.success("Curriculum Synchronized Successfully!");
            router.push("/admin/subjects/list");
        } catch (error) {
            Notiflix.Notify.failure("System Error: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (loading || isLoadingSubject) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-blue-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Getting subject details...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-2xl pb-32 pt-12">
            <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <div className="flex items-center gap-4 mb-2">
                        <LuBookOpen className="h-10 w-10 text-blue-600" />
                        <h1 className="text-5xl font-black text-slate-900 tracking-tight">Edit Subject</h1>
                    </div>
                    <p className="text-slate-500 font-medium italic ml-14">Update academic curriculum and course descriptors</p>
                </div>
                <Link
                    href="/admin/subjects/list"
                    className="bg-white border border-slate-200 text-slate-600 px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-sm flex items-center gap-3 active:scale-95 hover:bg-slate-50 transition-all"
                >
                    <LuChevronLeft className="h-4 w-4 text-blue-500" /> Back to Registry
                </Link>
            </header>

            <div className="bg-white p-12 rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50 animate-in fade-in slide-in-from-bottom-8 duration-1000 overflow-hidden relative group">
                <LuLayoutGrid className="absolute -right-8 -top-8 h-32 w-32 text-blue-500 opacity-5 group-hover:rotate-12 transition-transform duration-700" />

                <div className="space-y-10 relative z-10">
                    <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                            <LuGraduationCap className="h-3 w-3 text-blue-500" /> Academic Program
                        </label>
                        <div className="relative">
                            <select
                                className="w-full bg-slate-50 border-none rounded-2xl px-6 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none appearance-none cursor-pointer"
                                value={courseId}
                                onChange={(e) => setCourseId(e.target.value)}
                            >
                                <option value="">Select Degree Program</option>
                                {courses.map(c => {
                                    const dept = departments.find(d => d.id === c.departmentId);
                                    return (
                                        <option key={c.id} value={c.id}>
                                            {dept ? `${dept.name} - ` : ""}{c.name}
                                        </option>
                                    );
                                })}
                            </select>
                            <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none">
                                <LuChevronLeft className="h-4 w-4 text-slate-400 rotate-270" />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                <LuLayers className="h-3 w-3 text-blue-500" /> Academic Semester
                            </label>
                            <div className="relative">
                                <select
                                    className="w-full bg-slate-50 border-none rounded-2xl px-6 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none appearance-none cursor-pointer"
                                    value={semester}
                                    onChange={(e) => setSemester(e.target.value)}
                                >
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(s => (
                                        <option key={s} value={s}>Semester {s}</option>
                                    ))}
                                </select>
                                <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none">
                                    <LuChevronLeft className="h-4 w-4 text-slate-400 rotate-270" />
                                </div>
                            </div>
                        </div>
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                <LuClock className="h-3 w-3 text-blue-500" /> Weekly Periods
                            </label>
                            <div className="relative">
                                <LuActivity className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-blue-500/30" />
                                <input
                                    type="number"
                                    className="w-full bg-slate-50 border-none rounded-2xl px-14 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none"
                                    value={units}
                                    onChange={(e) => setUnits(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                            <LuCircleCheck className="h-3 w-3 text-blue-500" /> Subject Nomenclature
                        </label>
                        <div className="relative">
                            <LuBookOpen className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-blue-500/30" />
                            <input
                                className="w-full bg-slate-50 border-none rounded-2xl px-14 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none"
                                placeholder="e.g. Advanced Operating Systems"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="pt-8 flex flex-col md:flex-row gap-6">
                        <button
                            onClick={handleUpdate}
                            disabled={isSubmitting}
                            className="flex-1 bg-slate-900 hover:bg-black text-white py-8 rounded-[2rem] font-black uppercase tracking-[0.5em] text-[10px] transition-all shadow-2xl shadow-slate-200 disabled:opacity-20 flex items-center justify-center gap-6 group hover:-translate-y-1 active:scale-95"
                        >
                            {isSubmitting ? (
                                <>
                                    <LuActivity className="h-5 w-5 animate-spin" /> Updating subject...
                                </>
                            ) : (
                                <>
                                    <LuSave className="h-5 w-5 text-blue-400 group-hover:scale-125 transition-transform" /> Save Changes
                                </>
                            )}
                        </button>
                        <Link
                            href="/admin/subjects/list"
                            className="px-12 py-8 bg-slate-100 text-slate-600 rounded-[2rem] text-[10px] font-black uppercase tracking-[0.3em] flex items-center justify-center hover:bg-slate-200 transition-all active:scale-95 border border-slate-200"
                        >
                            <LuX className="h-4 w-4 mr-3" /> Discard
                        </Link>
                    </div>
                </div>
            </div>

            {/* System Status */}
            <div className="mt-12 bg-blue-50/50 border border-blue-100/50 p-8 rounded-[2.5rem] animate-in fade-in slide-in-from-bottom-4 duration-1000">
                <div className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-white rounded-2xl flex items-center justify-center shadow-sm">
                        <LuShieldCheck className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                        <h4 className="text-[10px] font-black text-blue-900 uppercase tracking-widest leading-none mb-1">Administrative Integrity</h4>
                        <p className="text-[10px] text-blue-700/60 font-medium uppercase tracking-[0.1em]">Changes to subject units will propagate across active timetables.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
