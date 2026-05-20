"use client";

import { useState, useEffect } from "react";
import { getSubjects } from "@/services/subject.service";
import { getFaculty } from "@/services/faculty.service";
import { getClasses } from "@/services/class.service";
import { getBatches } from "@/services/batch.service";
import { getDepartments } from "@/services/department.service";
import { addMapping } from "@/services/mapping.service";
import { getAcademicSettings } from "@/services/settings.service";
import { calculateAcademicDetails } from "@/utils/academic";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuLink,
    LuUser,
    LuBookOpen,
    LuLayers,
    LuChevronLeft,
    LuActivity,
    LuHistory,
    LuCirclePlus,
    LuBuilding2
} from "react-icons/lu";

export default function MappingPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [subjects, setSubjects] = useState([]);
    const [faculty, setFaculty] = useState([]);
    const [classes, setClasses] = useState([]);
    const [batches, setBatches] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [academicSettings, setAcademicSettings] = useState(null);
    const [selectedDeptId, setSelectedDeptId] = useState("");
    const [selectedClassId, setSelectedClassId] = useState("");
    const [subjectId, setSubjectId] = useState("");
    const [facultyId, setFacultyId] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);

    async function load() {
        if (!user) return;
        const [sub, fac, cls, batchList, depts, acad] = await Promise.all([
            getSubjects(user.orgId),
            getFaculty(user.orgId),
            getClasses(user.orgId),
            getBatches(user.orgId),
            getDepartments(user.orgId),
            getAcademicSettings(user.orgId)
        ]);
        setSubjects(sub);
        setFaculty(fac);
        setClasses(cls);
        setBatches(batchList);
        setDepartments(depts);
        setAcademicSettings(acad);
    }

    useEffect(() => {
        if (user) load();
    }, [user]);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    async function save() {
        if (!user) return;
        if (!subjectId || !facultyId) {
            return Notiflix.Notify.warning("Please select both a subject and a faculty member.");
        }
        setIsSubmitting(true);
        try {
            const cls = classes.find(c => c.id === selectedClassId);
            await addMapping({
                subjectId,
                facultyId,
                classId: selectedClassId,
                batchId: cls?.batchId || null,
                semester: cls?.semester || 1,
                orgId: user.orgId
            });
            Notiflix.Notify.success("Faculty Assignment Established Successfully!");
            setSubjectId("");
            setFacultyId("");
            router.push("/admin/mapping/list");
        } catch (error) {
            Notiflix.Notify.failure("Assignment Error: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (loading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-blue-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Loading teacher mappings...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-5xl pb-20 pt-6">
            <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <div className="flex items-center gap-3 mb-1">
                        <LuLink className="h-8 w-8 text-blue-600" />
                        <h1 className="text-4xl font-black text-slate-900 tracking-tight">Staff Mapping</h1>
                    </div>
                    <p className="text-slate-500 font-bold italic ml-11 text-sm">Connect faculty members to the academic subjects they teach</p>
                </div>
                <Link
                    href="/admin/mapping/list"
                    className="bg-white border border-slate-200 text-slate-600 px-6 py-3 rounded-xl text-[9px] font-black uppercase tracking-[0.2em] hover:bg-slate-50 transition-all shadow-sm flex items-center gap-3 active:scale-95"
                >
                    <LuHistory className="h-4 w-4 text-blue-500" /> View All
                </Link>
            </header>

            <div className="grid grid-cols-1 gap-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
                <div className="bg-white p-8 rounded-3xl shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                        <LuLink className="h-32 w-32 -rotate-12" />
                    </div>

                    <div className="space-y-8 relative z-10">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Filter Department</label>
                                <div className="relative">
                                    <LuBuilding2 className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                    <select
                                        className="w-full bg-slate-50/50 border-none rounded-xl px-12 py-4 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none appearance-none cursor-pointer"
                                        onChange={(e) => {
                                            setSelectedDeptId(e.target.value);
                                            setSelectedClassId("");
                                            setSubjectId("");
                                        }}
                                        value={selectedDeptId}
                                    >
                                        <option value="">All Departments</option>
                                        {departments.map((d, index) => (
                                            <option value={d.id} key={d.id || index}>
                                                {d.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Institutional Target</label>
                                <div className="relative">
                                    <LuLayers className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                    <select
                                        className="w-full bg-slate-50/50 border-none rounded-xl px-12 py-4 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none appearance-none cursor-pointer"
                                        onChange={(e) => {
                                            setSelectedClassId(e.target.value);
                                            setSubjectId("");
                                        }}
                                        value={selectedClassId}
                                    >
                                        <option value="">Select a Class</option>
                                        {classes
                                            .filter(c => {
                                                if (!selectedDeptId) return true;
                                                let deptId = c.departmentId;
                                                if (!deptId) {
                                                    const parentBatch = batches.find(b => b.id === c.batchId);
                                                    deptId = parentBatch?.departmentId;
                                                }
                                                return deptId === selectedDeptId;
                                            })
                                            .map((c, index) => {
                                                let deptId = c.departmentId;
                                                if (!deptId) {
                                                    const parentBatch = batches.find(b => b.id === c.batchId);
                                                    deptId = parentBatch?.departmentId;
                                                }
                                                const dept = departments.find(d => d.id === deptId);
                                                return (
                                                    <option value={c.id} key={c.id || index}>
                                                        {dept ? `${dept.name} - ` : ""}{c.name} 
                                                    </option>
                                                );
                                            })}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Academic Subject</label>
                                <div className="relative">
                                    <LuBookOpen className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                    <select
                                        className="w-full bg-slate-50/50 border-none rounded-xl px-12 py-4 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none appearance-none cursor-pointer disabled:opacity-30"
                                        onChange={(e) => setSubjectId(e.target.value)}
                                        value={subjectId}
                                        disabled={!selectedClassId}
                                    >
                                        <option value="">{selectedClassId ? "Select a Subject" : "Waiting for class..."}</option>
                                        {(() => {
                                            const cls = classes.find(c => c.id === selectedClassId);
                                            if (!cls) return [];
                                            
                                            // Handle indirect course link via batch (Issue Fix)
                                            let targetCourseId = cls.courseId;
                                            if (!targetCourseId && cls.batchId) {
                                                const batch = batches.find(b => b.id === cls.batchId);
                                                targetCourseId = batch?.courseId;
                                            }

                                            const filteredSubjects = subjects.filter(s => {
                                                // Primary match: Program ID
                                                if (targetCourseId && s.courseId !== targetCourseId) return false;
                                                // Secondary match: Semester must match the class semester
                                                if (Number(s.semester) !== Number(cls.semester)) return false;
                                                return true;
                                            });

                                            // Sort alphabetically
                                            const sortedSubjects = [...filteredSubjects].sort((a, b) => 
                                                a.subjectName.localeCompare(b.subjectName)
                                            );

                                            return sortedSubjects.map((s, index) => (
                                                <option value={s.id} key={s.id || index}>
                                                    {s.subjectName} ({s.weeklyPeriods}P)
                                                </option>
                                            ));
                                        })()}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-center -my-4 relative">
                            <div className="h-14 w-14 bg-white border border-slate-100 rounded-3xl flex items-center justify-center text-blue-600 shadow-xl z-10 group-hover:rotate-180 transition-transform duration-700">
                                <LuLink className="h-6 w-6" />
                            </div>
                            <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-blue-100 to-transparent -z-0"></div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Assigned Faculty</label>
                            <div className="relative">
                                <LuUser className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                <select
                                    className="w-full bg-slate-50/50 border-none rounded-xl px-12 py-4 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none appearance-none cursor-pointer"
                                    onChange={(e) => setFacultyId(e.target.value)}
                                    value={facultyId}
                                >
                                    <option value="">Select a Faculty Member</option>
                                    {faculty.filter(f => f.isDeleted !== true).map((f, index) => (
                                        <option value={f.id} key={f.id || index}>
                                            {f.name} • {departments.find(d => d.id === f.department)?.name || "General"}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="pt-4">
                            <button
                                onClick={save}
                                disabled={isSubmitting}
                                className="w-full bg-slate-900 hover:bg-black text-white py-6 rounded-2xl font-black uppercase tracking-[0.3em] text-[10px] transition-all shadow-xl shadow-slate-200 disabled:opacity-20 flex items-center justify-center gap-4 group hover:-translate-y-1 active:scale-95"
                            >
                                  {isSubmitting ? (
                                    <>
                                        <LuActivity className="h-4 w-4 animate-spin" /> Establishing...
                                    </>
                                ) : (
                                    <>
                                        <LuCirclePlus className="h-4 w-4 text-blue-400 group-hover:scale-125 transition-transform" /> Establish Assignment
                                    </>
                                )}
                            </button>
                            <p className="text-[9px] text-slate-400 mt-4 uppercase font-black tracking-[0.3em] text-center opacity-60">
                                This mapping will reflect in the auto-generated institutional timetable
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
