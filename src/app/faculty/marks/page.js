"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { getClasses, getClassesByIds } from "@/services/class.service";
import { getSubjects, getSubjectsByIds } from "@/services/subject.service";
import { getMappingsByFaculty } from "@/services/mapping.service";
import { getBatches } from "@/services/batch.service";
import { getDepartments } from "@/services/department.service";
import { getUsersByRole } from "@/services/user.service";
import { saveMarks, getClassMarks } from "@/services/marks.service";
import Notiflix from "notiflix";
import {
    LuGraduationCap,
    LuClipboardList,
    LuLayers,
    LuBookOpen,
    LuCircleCheck,
    LuActivity,
    LuSave,
    LuTarget,
    LuChevronLeft
} from "react-icons/lu";

export default function MarksEntry() {
    const { user } = useAuth();
    const [classes, setClasses] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [batches, setBatches] = useState([]);
    const [students, setStudents] = useState([]);

    const [selectedClass, setSelectedClass] = useState("");
    const [selectedSubject, setSelectedSubject] = useState("");
    const [marks, setMarks] = useState({}); // { studentId: value }
    const [assessmentType, setAssessmentType] = useState("Internal 1");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [mappings, setMappings] = useState([]);
    const [isLoadingContext, setIsLoadingContext] = useState(false);

    async function loadInitial() {
        if (!user) return;
        setIsLoadingContext(true);
        try {
            const [maps, batchList, depts] = await Promise.all([
                getMappingsByFaculty(user.orgId, user.id),
                getBatches(user.orgId),
                getDepartments(user.orgId)
            ]);
            setMappings(maps);
            setBatches(batchList);
            setDepartments(depts);

            const uniqueClassIds = [...new Set(maps.map(m => m.classId).filter(Boolean))];
            const classDetails = await getClassesByIds(user.orgId, uniqueClassIds);
            setClasses(classDetails);
        } catch (error) {
            console.error("Context Load Error:", error);
        } finally {
            setIsLoadingContext(false);
        }
    }

    useEffect(() => { if (user) loadInitial(); }, [user]);

    async function loadStudents() {
        if (!selectedClass) {
            setStudents([]);
            setMarks({});
            setSubjects([]);
            return;
        }
        setSelectedSubject(""); // reset subject when class changes
        
        // Load subjects assigned to this faculty for this class
        const classMaps = mappings.filter(m => m.classId === selectedClass);
        const subjectIds = [...new Set(classMaps.map(m => m.subjectId).filter(Boolean))];
        const subDetails = await getSubjectsByIds(user.orgId, subjectIds);
        setSubjects(subDetails);

        const list = await getUsersByRole(user.orgId, "STUDENT", selectedClass);
        setStudents(list || []);

        const initial = {};
        (list || []).forEach(s => initial[s.id] = "");
        setMarks(initial);
    }

    useEffect(() => {
        if (user?.orgId) loadStudents();
    }, [selectedClass, user?.orgId]);

    useEffect(() => {
        async function fetchExistingMarks() {
            if (!user?.orgId || !selectedClass || !selectedSubject || !assessmentType) return;
            const existingMarks = await getClassMarks(user.orgId, selectedClass, selectedSubject, assessmentType);
            if (existingMarks && existingMarks.length > 0) {
                setMarks(prev => {
                    const newMarks = { ...prev };
                    existingMarks.forEach(m => {
                        newMarks[m.studentUid] = m.score;
                    });
                    return newMarks;
                });
            }
        }
        fetchExistingMarks();
    }, [selectedClass, selectedSubject, assessmentType, user?.orgId]);

    function handleMarkChange(id, val) {
        setMarks(prev => ({ ...prev, [id]: val }));
    }

    async function submit() {
        if (!selectedClass || !selectedSubject) {
            return Notiflix.Notify.warning("Please select class and subject designation.");
        }

        const classData = classes.find(c => c.id === selectedClass);

        const marksList = students.map(s => ({
            studentUid: s.id,
            studentName: s.name,
            classId: selectedClass,
            batchId: classData?.batchId || "unknown",
            subjectId: selectedSubject,
            score: Number(marks[s.id]),
            maxScore: 100,
            examType: assessmentType,
            facultyUid: user.id,
            orgId: user.orgId
        }));

        setIsSubmitting(true);
        try {
            await saveMarks(marksList);
            Notiflix.Notify.success("Grade synchronization complete!");
        } catch (error) {
            Notiflix.Notify.failure("Synchronization Error: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (!user || isLoadingContext) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-blue-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Opening the grading sheet...</p>
        </div>
    );

    return (
        <div className="container max-w-7xl pb-32 pt-8">
            <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <div className="flex items-center gap-4 mb-2">
                        <LuGraduationCap className="h-10 w-10 text-blue-600" />
                        <h1 className="text-5xl font-black text-slate-900 tracking-tight">Grade Entry</h1>
                    </div>
                    <p className="text-slate-500 font-medium italic ml-14">Record and synchronize internal assessment scores for your students</p>
                </div>
                <div className="flex gap-4">
                    <div className="bg-white border border-slate-200 text-slate-600 px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-sm flex items-center gap-3">
                        <LuTarget className="h-4 w-4 text-blue-500" /> Phase: {assessmentType}
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Configuration Sidebar */}
                <aside className="lg:col-span-4 space-y-8 animate-in fade-in slide-in-from-left-8 duration-1000">
                    <div className="bg-slate-900 p-10 rounded-[3rem] text-white shadow-2xl shadow-slate-200 overflow-hidden relative group">
                        <LuLayers className="absolute -right-8 -top-8 h-32 w-32 text-blue-500 opacity-10 group-hover:rotate-12 transition-transform duration-700" />
                        <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-400 mb-8 flex items-center gap-2 relative z-10">
                            <LuLayers className="h-3 w-3" /> Parameters
                        </h3>

                        <div className="space-y-8 relative z-10">
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Assessment Phase</label>
                                <div className="relative">
                                    <select
                                        className="w-full bg-white/10 border-none rounded-2xl px-6 py-5 text-lg font-black text-white focus:ring-4 focus:ring-blue-500/20 transition-all outline-none appearance-none cursor-pointer"
                                        value={assessmentType}
                                        onChange={(e) => setAssessmentType(e.target.value)}
                                    >
                                        <option className="text-slate-900" value="Internal 1">Internal Assessment 1</option>
                                        <option className="text-slate-900" value="Internal 2">Internal Assessment 2</option>
                                        <option className="text-slate-900" value="Model Exam">Model Examination</option>
                                        <option className="text-slate-900" value="Assignments">Assignments</option>
                                    </select>
                                    <LuClipboardList className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-white/30 pointer-events-none" />
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Institutional Target</label>
                                <div className="relative">
                                    <select
                                        className="w-full bg-white/10 border-none rounded-2xl px-6 py-5 text-lg font-black text-white focus:ring-4 focus:ring-blue-500/20 transition-all outline-none appearance-none cursor-pointer"
                                        value={selectedClass}
                                        onChange={(e) => setSelectedClass(e.target.value)}
                                    >
                                        <option className="text-slate-900" value="">Select Assigned Class</option>
                                        {classes.map(c => {
                                            const deptId = c.departmentId || batches.find(b => b.id === c.batchId)?.departmentId;
                                            const dept = departments.find(d => d.id === deptId);
                                            return (
                                                <option className="text-slate-900 font-medium" key={c.id} value={c.id}>
                                                    {dept ? `${dept.name} — ` : ""}{c.name}
                                                </option>
                                            );
                                        })}
                                    </select>
                                    <LuLayers className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-white/30 pointer-events-none" />
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Academic Course</label>
                                <div className="relative">
                                    <select
                                        className="w-full bg-white/10 border-none rounded-2xl px-6 py-5 text-lg font-black text-white focus:ring-4 focus:ring-blue-500/20 transition-all outline-none appearance-none cursor-pointer disabled:opacity-30"
                                        value={selectedSubject}
                                        onChange={(e) => setSelectedSubject(e.target.value)}
                                        disabled={!selectedClass}
                                    >
                                        <option className="text-slate-900" value="">
                                            {!selectedClass ? "Awaiting Class..." : "Select Subject Unit"}
                                        </option>
                                        {subjects.map(s => (
                                            <option className="text-slate-900 font-medium" key={s.id} value={s.id}>
                                                {s.subjectName || s.name}
                                            </option>
                                        ))}
                                    </select>
                                    <LuBookOpen className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-white/30 pointer-events-none" />
                                </div>
                            </div>
                        </div>
                    </div>
                </aside>

                {/* Entry Area */}
                <main className="lg:col-span-8 animate-in fade-in slide-in-from-right-8 duration-1000">
                    {!selectedClass ? (
                        <div className="bg-white h-[600px] flex flex-col items-center justify-center border-2 border-dashed border-slate-200 text-slate-300 rounded-[4rem] group hover:border-blue-200 transition-colors">
                            <LuClipboardList className="h-24 w-24 mb-8 opacity-10 group-hover:opacity-20 group-hover:scale-110 transition-all duration-700" />
                            <p className="font-black uppercase tracking-[0.3em] text-[10px] text-slate-400">Awaiting Grade Configuration</p>
                            <p className="text-sm text-slate-400 mt-4 italic font-medium">Select a class from the sidebar to initialize the grading roster</p>
                        </div>
                    ) : (
                        <div className="space-y-8">
                            <div className="bg-white rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50 overflow-hidden">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50">
                                            <th className="p-8 text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Student Roster</th>
                                            <th className="p-8 text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] text-right">Score (Max 100)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {students.map(s => (
                                            <tr key={s.id} className="hover:bg-blue-50/30 transition-all group">
                                                <td className="p-8">
                                                    <div className="font-black text-slate-900 tracking-tight leading-tight group-hover:text-blue-600 transition-colors">{s.name}</div>
                                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-1">Roll: {s.rollNo || "N/A"}</div>
                                                </td>
                                                <td className="p-8 text-right">
                                                    <div className="relative inline-block">
                                                        <input
                                                            type="number"
                                                            max="100"
                                                            min="0"
                                                            className="w-32 text-center font-black text-xl text-blue-600 bg-slate-50 border-none rounded-2xl py-4 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none"
                                                            value={marks[s.id] || ""}
                                                            onChange={(e) => handleMarkChange(s.id, e.target.value)}
                                                            placeholder="0"
                                                        />
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="pt-4 pb-20">
                                <button
                                    onClick={submit}
                                    disabled={isSubmitting || !selectedSubject}
                                    className="w-full bg-slate-900 hover:bg-black text-white py-8 rounded-[2.5rem] font-black uppercase tracking-[0.5em] text-[10px] transition-all shadow-2xl shadow-slate-200 hover:-translate-y-1 active:scale-95 flex items-center justify-center gap-6 group disabled:opacity-20"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <LuActivity className="h-5 w-5 animate-spin" /> Synchronizing Grades...
                                        </>
                                    ) : (
                                        <>
                                            <LuSave className="h-5 w-5 text-blue-400 group-hover:scale-125 transition-transform" /> Commit Marks to Cloud Registry
                                        </>
                                    )}
                                </button>
                                {!selectedSubject && (
                                    <div className="flex items-center justify-center gap-3 mt-6">
                                        <LuCircleCheck className="h-4 w-4 text-slate-300" />
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">
                                            Select a subject unit to enable synchronization
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
