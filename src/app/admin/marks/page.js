"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { getClasses } from "@/services/class.service";
import { getSubjects } from "@/services/subject.service";
import { getStudents } from "@/services/student.service";
import { saveMarks } from "@/services/marks.service";
import Notiflix from "notiflix";
import {
    LuGraduationCap,
    LuSettings,
    LuHouse,
    LuBook,
    LuLayers,
    LuUsers,
    LuActivity,
    LuCircleCheck,
    LuSearch
} from "react-icons/lu";

export default function MarksEntryPage() {
    const { user, loading } = useAuth();
    const [classes, setClasses] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [students, setStudents] = useState([]);
    const [marksData, setMarksData] = useState({}); // { studentId: { mid: "", final: "" } }

    const [selectedClassId, setSelectedClassId] = useState("");
    const [selectedSubjectId, setSelectedSubjectId] = useState("");
    const [examType, setExamType] = useState("Mid-Term");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (user) {
            getClasses(user.orgId).then(setClasses);
        }
    }, [user]);

    useEffect(() => {
        if (selectedClassId) {
            getSubjects(user.orgId, selectedClassId).then(setSubjects);
            getStudents(user.orgId, { classId: selectedClassId }).then(list => {
                setStudents(list);
                const initial = {};
                list.forEach(s => initial[s.id] = { score: "" });
                setMarksData(initial);
            });
        } else {
            setSubjects([]);
            setStudents([]);
        }
    }, [selectedClassId, user]);

    const handleMarkChange = (studentId, value) => {
        setMarksData(prev => ({
            ...prev,
            [studentId]: { score: value }
        }));
    };

    async function submit() {
        if (!selectedClassId || !selectedSubjectId) {
            return Notiflix.Notify.warning("Academic parameters incomplete. Select class and subject.");
        }

        setIsSubmitting(true);
        try {
            const selectedClass = classes.find(c => c.id === selectedClassId);
            const marksList = students.map(s => ({
                orgId: user.orgId,
                studentUid: s.id,
                studentName: s.name,
                classId: selectedClassId,
                batchId: selectedClass?.batchId || null,
                subjectId: selectedSubjectId,
                examType,
                score: marksData[s.id]?.score || "0",
                semester: selectedClass?.semester || 1,
                year: selectedClass?.year || 1
            }));

            await saveMarks(marksList);
            Notiflix.Notify.success("Institutional Grades Published Successfully");
        } catch (error) {
            Notiflix.Notify.failure("System Error: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (loading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Loading the gradebook...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="max-w-7xl mx-auto space-y-12 py-12 px-4 pb-32">
            <header className="animate-in fade-in slide-in-from-top-4 duration-700">
                <div className="flex items-center gap-4 mb-2">
                    <LuGraduationCap className="h-10 w-10 text-indigo-600" />
                    <h1 className="text-6xl font-black text-slate-900 tracking-tight">Gradebook</h1>
                </div>
                <p className="text-slate-500 font-medium italic ml-14">Record and manage academic performance with institutional integrity</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                <aside className="lg:col-span-4 animate-in fade-in slide-in-from-left-8 duration-1000">
                    <div className="bg-slate-900 p-10 rounded-[3rem] shadow-[0_30px_80px_rgba(0,0,0,0.15)] border-none sticky top-12 overflow-hidden group">
                        <LuSettings className="absolute -right-4 -top-4 h-24 w-24 text-white/5 group-hover:rotate-45 transition-transform duration-700" />

                        <div className="flex items-center gap-3 mb-10 relative z-10">
                            <div className="h-10 w-10 bg-indigo-500/20 rounded-2xl flex items-center justify-center text-indigo-400">
                                <LuSettings className="h-5 w-5" />
                            </div>
                            <h3 className="text-xs font-black uppercase tracking-[0.3em] text-white">Registry Logic</h3>
                        </div>

                        <div className="space-y-8 relative z-10">
                            <div className="space-y-3">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-2 flex items-center gap-2">
                                    <LuHouse className="h-3 w-3" /> Target Class
                                </label>
                                <select
                                    className="w-full bg-slate-800/50 border-slate-700 text-white rounded-2xl px-6 py-4 text-sm font-black focus:ring-4 focus:ring-indigo-500/20 transition-all outline-none appearance-none cursor-pointer"
                                    value={selectedClassId}
                                    onChange={(e) => setSelectedClassId(e.target.value)}
                                >
                                    <option value="">Select Target</option>
                                    {classes.map(c => <option key={c.id} value={c.id}>{c.name} ({c.section})</option>)}
                                </select>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-2 flex items-center gap-2">
                                    <LuBook className="h-3 w-3" /> Subject
                                </label>
                                <div className="relative">
                                    <select
                                        className="w-full bg-slate-800/50 border-slate-700 text-white rounded-2xl px-6 py-4 text-sm font-black focus:ring-4 focus:ring-indigo-500/20 transition-all outline-none appearance-none cursor-pointer disabled:opacity-30"
                                        value={selectedSubjectId}
                                        onChange={(e) => setSelectedSubjectId(e.target.value)}
                                        disabled={!selectedClassId}
                                    >
                                        <option value="">Select Module</option>
                                        {subjects.map(s => <option key={s.id} value={s.id}>{s.name || s.subjectName}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 ml-2 flex items-center gap-2">
                                    <LuLayers className="h-3 w-3" /> Assessment
                                </label>
                                <select
                                    className="w-full bg-slate-800/50 border-slate-700 text-white rounded-2xl px-6 py-4 text-sm font-black focus:ring-4 focus:ring-indigo-500/20 transition-all outline-none appearance-none cursor-pointer"
                                    value={examType}
                                    onChange={(e) => setExamType(e.target.value)}
                                >
                                    <option value="Mid-Term">Mid-Term Cycle</option>
                                    <option value="Final-Exam">Final Examination</option>
                                    <option value="Assignment">Practical Artifact</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </aside>

                <main className="lg:col-span-8 animate-in fade-in slide-in-from-right-8 duration-1000">
                    {!selectedClassId ? (
                        <div className="bg-slate-50/50 rounded-[4rem] border-2 border-dashed border-slate-200 h-[600px] flex flex-col items-center justify-center text-slate-400 p-12 text-center group">
                            <LuSearch className="h-24 w-24 mb-8 opacity-10 group-hover:scale-110 transition-transform duration-700" />
                            <p className="font-black uppercase tracking-[0.3em] text-[10px]">Awaiting Academic Context</p>
                            <p className="text-slate-400 mt-2 italic">Define institutional parameters in the registry sidebar to begin grading</p>
                        </div>
                    ) : (
                        <div className="bg-white rounded-[4rem] shadow-[0_40px_120px_rgba(0,0,0,0.06)] border border-slate-100/50 overflow-hidden">
                            <div className="bg-slate-50/50 border-b border-slate-100 p-10 flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                    <LuUsers className="h-5 w-5 text-indigo-600" />
                                    <h2 className="text-xl font-black text-slate-900 tracking-tight">Academic Roster</h2>
                                </div>
                                <span className="bg-white border border-slate-100 text-indigo-600 px-6 py-2 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-sm">
                                    {students.length} Entries Detected
                                </span>
                            </div>
                            <div className="divide-y divide-slate-50 max-h-[800px] overflow-y-auto custom-scrollbar">
                                {students.map((s, idx) => (
                                    <div
                                        key={s.id}
                                        className="px-10 py-8 flex items-center justify-between hover:bg-indigo-50/10 transition-all duration-300 group"
                                        style={{ animationDelay: `${idx * 50}ms` }}
                                    >
                                        <div className="flex items-center gap-6">
                                            <div className="h-14 w-14 bg-white border border-slate-100 rounded-2xl flex items-center justify-center font-black text-slate-400 shadow-sm group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-all duration-500">
                                                {s.name[0]}
                                            </div>
                                            <div>
                                                <p className="font-black text-slate-900 text-lg leading-tight group-hover:text-indigo-600 transition-colors">{s.name}</p>
                                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1.5 flex items-center gap-2">
                                                    <LuActivity className="h-2.5 w-2.5 text-indigo-300" /> Roll: {s.rollNo || "N/A"}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="relative group/input">
                                                <input
                                                    type="number"
                                                    placeholder="0"
                                                    className="w-28 text-center py-4 bg-slate-50 border-none rounded-2xl font-black text-indigo-600 text-xl focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                                    value={marksData[s.id]?.score || ""}
                                                    onChange={(e) => handleMarkChange(s.id, e.target.value)}
                                                />
                                                <div className="absolute inset-0 rounded-2xl border-2 border-transparent group-focus-within/input:border-indigo-500/20 pointer-events-none transition-all"></div>
                                            </div>
                                            <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] transform -rotate-90">MAX 100</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="p-12 bg-slate-50/30 border-t border-slate-50 flex justify-end">
                                <button
                                    onClick={submit}
                                    disabled={isSubmitting}
                                    className="bg-slate-900 hover:bg-black text-white px-12 py-5 rounded-[2rem] font-black uppercase tracking-[0.3em] text-[10px] transition-all shadow-2xl shadow-slate-200 active:scale-95 disabled:opacity-30 disabled:active:scale-100 flex items-center gap-4 overflow-hidden relative group"
                                >
                                    <div className="absolute inset-0 bg-indigo-600 translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-expo"></div>
                                    <span className="relative z-10 flex items-center gap-4">
                                        {isSubmitting ? (
                                            <>
                                                <LuActivity className="h-4 w-4 animate-spin" /> Finalizing Grades...
                                            </>
                                        ) : (
                                            <>
                                                <LuCircleCheck className="h-4 w-4" /> Publish Marks
                                            </>
                                        )}
                                    </span>
                                </button>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
