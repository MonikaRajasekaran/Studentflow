"use client";

import { useState, useEffect } from "react";
import { addSubject } from "@/services/subject.service";
import { getCourses } from "@/services/course.service";
import { getDepartments } from "@/services/department.service";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuBookOpen,
    LuLayers,
    LuHouse,
    LuChevronLeft,
    LuSave,
    LuActivity,
    LuZap,
    LuTimer,
    LuLayoutGrid,
    LuDownload,
    LuUpload,
    LuFileSpreadsheet,
    LuTriangleAlert,
    LuCircleCheck,
    LuUserPlus
} from "react-icons/lu";

export default function CreateSubjectPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    
    // Modes
    const [mode, setMode] = useState("single"); // 'single' or 'bulk'
    const [bulkText, setBulkText] = useState("");
    const [progress, setProgress] = useState({ current: 0, total: 0 });

    // Single Form States
    const [name, setName] = useState("");
    const [units, setUnits] = useState(4);
    const [courseId, setCourseId] = useState("");
    const [semester, setSemester] = useState(1);
    const [courses, setCourses] = useState([]);
    const [type, setType] = useState("theory");
    const [labDuration, setLabDuration] = useState(2);
    const [departments, setDepartments] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    async function load() {
        if (!user) return;
        const [courseSnap, deptSnap] = await Promise.all([
            getCourses(user.orgId),
            getDepartments(user.orgId)
        ]);
        setCourses(courseSnap);
        setDepartments(deptSnap);
    }

    useEffect(() => {
        if (user) load();
    }, [user]);

    async function save() {
        if (!user || !name || !courseId) {
            return Notiflix.Notify.warning("Subject designation and program selection required.");
        }
        if (type === 'lab' && parseInt(units) % parseInt(labDuration) !== 0) {
            return Notiflix.Notify.failure(`Lab periods (${units}) must be a multiple of duration (${labDuration}).`);
        }
        setIsSubmitting(true);
        try {
            await addSubject({
                subjectName: name,
                subjectType: type,
                weeklyPeriods: parseInt(units),
                labDuration: type === 'lab' ? parseInt(labDuration) : 1,
                maxDailyPeriods: type === 'lab' ? parseInt(labDuration) : 2,
                courseId: courseId,
                semester: parseInt(semester),
                orgId: user.orgId,
                createdAt: new Date()
            });
            Notiflix.Notify.success("Institutional Curriculum Updated Successfully");
            setName("");
            setUnits(4);
            setType("theory");
        } catch (error) {
            Notiflix.Notify.failure("System Error: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleBulkEnroll() {
        if (!user) return;
        if (!bulkText.trim()) return Notiflix.Notify.warning("Registry data required for bulk synchronization");

        const allLines = bulkText.split("\n").map(l => l.trim()).filter(l => l);
        if (allLines.length === 0) return;

        // 1. Detect Header
        let headerLine = allLines.find(l => 
            l.toLowerCase().includes("subject") || 
            l.toLowerCase().includes("course") || 
            l.toLowerCase().includes("sem")
        );

        let indices = {
            subjectName: 0,
            courseName: 1,
            semester: 2,
            weeklyPeriods: 3,
            subjectType: 4,
            labDuration: 5
        };

        if (headerLine) {
            const cols = headerLine.split(/[,\t;]/).map(s => s.trim().toLowerCase());
            const findIdx = (terms) => {
                for (const term of terms) {
                    const idx = cols.findIndex(c => c.includes(term));
                    if (idx !== -1) return idx;
                }
                return -1;
            };

            indices.subjectName = findIdx(["subject", "name", "title"]);
            indices.courseName = findIdx(["course", "program", "degree"]);
            indices.semester = findIdx(["sem", "cycle"]);
            indices.weeklyPeriods = findIdx(["period", "load", "weekly", "unit"]);
            indices.subjectType = findIdx(["type", "modality"]);
            indices.labDuration = findIdx(["duration", "lab"]);

            // Fallbacks
            if (indices.subjectName === -1) indices.subjectName = 0;
            if (indices.courseName === -1) indices.courseName = 1;
            if (indices.semester === -1) indices.semester = 2;
        }

        const dataLines = allLines.filter(l => l !== headerLine);

        setIsSubmitting(true);
        setProgress({ current: 0, total: dataLines.length });

        let successCount = 0;
        let errors = [];

        try {
            for (let i = 0; i < dataLines.length; i++) {
                const cols = dataLines[i].split(/[,\t;]/).map(s => s.trim());
                if (cols.length < 2) continue;

                const normalize = (str) => str?.toString().toLowerCase().replace(/[^a-z0-9]/g, "") || "";

                let subjectName = cols[indices.subjectName];
                let rawCourse = cols[indices.courseName];
                let rawSemester = cols[indices.semester];
                let rawPeriods = (indices.weeklyPeriods !== -1 && cols[indices.weeklyPeriods]) ? cols[indices.weeklyPeriods] : "4";
                let rawType = (indices.subjectType !== -1 && cols[indices.subjectType]) ? cols[indices.subjectType] : "theory";
                let rawDuration = (indices.labDuration !== -1 && cols[indices.labDuration]) ? cols[indices.labDuration] : "2";

                // Resolve Course ID
                let courseMatch = null;
                if (rawCourse && rawCourse.trim()) {
                    const normRaw = normalize(rawCourse);
                    courseMatch = courses.find(c => {
                        const dept = departments.find(d => d.id === c.departmentId);
                        const normCourseName = normalize(c.name);
                        const normDeptName = dept ? normalize(dept.name) : "";
                        const normFullyQualified = normalize(c.name + " " + (dept?.name || ""));

                        // Scenario 1: Exact match of fully qualified name (e.g. "B.Sc English" vs "bscenglish")
                        if (normFullyQualified === normRaw) return true;

                        // Scenario 2: Exact match of ID
                        if (normalize(c.id) === normRaw) return true;

                        // Scenario 3: Fuzzy match (e.g., both "bsc" and "english" are in the raw string "B.Sc English")
                        if (normRaw.includes(normCourseName) && normDeptName && normRaw.includes(normDeptName)) return true;

                        return false;
                    });

                    // Scenario 4: Fallback match by course name alone (if unique or no dept provided)
                    if (!courseMatch) {
                        courseMatch = courses.find(c => normalize(c.name) === normRaw);
                    }
                }

                if (!subjectName) {
                    errors.push(`Line ${i + 1}: Subject Name is missing`);
                    continue;
                }

                if (!courseMatch) {
                    errors.push(`Line ${i + 1} (${subjectName}): Program "${rawCourse || "Blank"}" not found`);
                    continue;
                }

                const semesterVal = parseInt(rawSemester) || 1;
                const periodsVal = parseInt(rawPeriods) || 4;
                const durationVal = parseInt(rawDuration) || 2;
                
                const typeStr = rawType?.toString().toLowerCase().trim() || "theory";
                const typeVal = ["theory", "lab", "tutorial"].includes(typeStr) ? typeStr : "theory";

                if (typeVal === 'lab' && periodsVal % durationVal !== 0) {
                    errors.push(`Line ${i + 1} (${subjectName}): Lab periods (${periodsVal}) must be a multiple of duration (${durationVal})`);
                    continue;
                }

                await addSubject({
                    subjectName,
                    subjectType: typeVal,
                    weeklyPeriods: periodsVal,
                    labDuration: typeVal === 'lab' ? durationVal : 1,
                    maxDailyPeriods: typeVal === 'lab' ? durationVal : 2,
                    courseId: courseMatch.id,
                    semester: semesterVal,
                    orgId: user.orgId,
                    createdAt: new Date()
                });

                successCount++;
                setProgress(prev => ({ ...prev, current: i + 1 }));
            }

            if (errors.length > 0) {
                Notiflix.Report.info(
                    'Bulk Intake Summary',
                    `Processed ${successCount} subjects. ${errors.length} issues skipped:<br><br>${errors.join('<br>')}`,
                    'View Issues',
                    () => {
                        router.push("/admin/subjects/list");
                    }
                );
            } else {
                Notiflix.Notify.success(`Successfully uploaded all ${successCount} subjects!`);
                router.push("/admin/subjects/list");
            }
        } catch (error) {
            Notiflix.Notify.failure("Bulk Operation Failed: " + error.message);
        } finally {
            setIsSubmitting(false);
            setProgress({ current: 0, total: 0 });
        }
    }

    const downloadTemplate = () => {
        const headers = "Subject Name, Course Name, Semester, Weekly Load, Subject Type, Lab Duration";
        const sample = "Advanced Operating Systems, B.Sc Computer Science, 5, 4, theory, 1\nDigital Electronics Lab, B.Sc Computer Science, 3, 4, lab, 2";
        const content = `${headers}\n${sample}`;
        const blob = new Blob([content], { type: "text/csv" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "subjects_bulk_template.csv";
        a.click();
    };

    if (loading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Preparing subject list...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="max-w-4xl mx-auto py-12 px-4 pb-32">
            <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <div className="flex items-center gap-4 mb-2">
                        <LuBookOpen className="h-10 w-10 text-indigo-600" />
                        <h1 className="text-5xl font-black text-slate-900 tracking-tight">Curriculum Builder</h1>
                    </div>
                    <p className="text-slate-500 font-medium italic ml-14">Architect institutional subjects and organize by academic cycles</p>
                </div>
                <Link href="/admin/subjects/list" className="bg-slate-100 text-slate-600 px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-slate-200 transition-all flex items-center gap-2 active:scale-95 shadow-sm">
                    <LuChevronLeft className="h-3.5 w-3.5" /> Back to List
                </Link>
            </header>

            {/* Mode Selector */}
            <div className="flex gap-1.5 mb-8 bg-slate-100 p-1.5 rounded-xl w-fit animate-in fade-in slide-in-from-left-4 duration-700">
                <button
                    onClick={() => setMode("single")}
                    className={`px-6 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 ${mode === "single" ? "bg-white text-indigo-600 shadow-xl" : "text-slate-500 hover:text-slate-700"}`}
                >
                    <LuUserPlus className="h-3 w-3" /> Single Entry
                </button>
                <button
                    onClick={() => setMode("bulk")}
                    className={`px-6 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 ${mode === "bulk" ? "bg-white text-indigo-600 shadow-xl" : "text-slate-500 hover:text-slate-700"}`}
                >
                    <LuFileSpreadsheet className="h-3 w-3" /> Bulk Intake
                </button>
            </div>

            {mode === "single" ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                    <div className="lg:col-span-7 animate-in fade-in slide-in-from-left-8 duration-1000">
                        <div className="bg-white p-10 rounded-[3rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50 space-y-8 relative overflow-hidden group">
                            <LuLayoutGrid className="absolute -right-8 -top-8 h-32 w-32 text-indigo-600 opacity-5 group-hover:rotate-12 transition-transform duration-700" />

                            <div className="space-y-3 relative z-10">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                    <LuHouse className="h-3 w-3" /> Academic Program
                                </label>
                                <select
                                    className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer"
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
                            </div>

                            <div className="grid grid-cols-2 gap-8 relative z-10">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                        <LuLayers className="h-3 w-3" /> Academic Cycle
                                    </label>
                                    <select
                                        className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer"
                                        value={semester}
                                        onChange={(e) => setSemester(e.target.value)}
                                    >
                                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(s => (
                                            <option key={s} value={s}>Semester {s}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                        <LuTimer className="h-3 w-3" /> Weekly Load
                                    </label>
                                    <input
                                        type="number"
                                        className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 placeholder:text-slate-300 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none text-center"
                                        value={units}
                                        onChange={(e) => setUnits(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className={`grid gap-8 relative z-10 transition-all ${type === 'lab' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                        <LuZap className="h-3 w-3" /> Subject Modality
                                    </label>
                                    <select
                                        className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer"
                                        value={type}
                                        onChange={(e) => setType(e.target.value)}
                                    >
                                        <option value="theory">Theory Class</option>
                                        <option value="lab">Lab / Practical</option>
                                        <option value="tutorial">Tutorial</option>
                                    </select>
                                </div>
                                {type === 'lab' && (
                                    <div className="space-y-3 animate-in fade-in zoom-in duration-300">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                            <LuActivity className="h-3 w-3" /> Slot Duration
                                        </label>
                                        <select
                                            className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none appearance-none cursor-pointer"
                                            value={labDuration}
                                            onChange={(e) => setLabDuration(e.target.value)}
                                        >
                                            <option value={2}>2 Consecutive Units</option>
                                            <option value={3}>3 Consecutive Units</option>
                                            <option value={4}>4 Consecutive Units</option>
                                        </select>
                                    </div>
                                )}
                            </div>

                            <div className="space-y-3 relative z-10">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                    <LuBookOpen className="h-3 w-3" /> Subject Designation
                                </label>
                                <input
                                    className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 placeholder:text-slate-300 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                    placeholder="e.g. Advanced Operating Systems"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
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
                                            <LuSave className="h-4 w-4 text-indigo-400 group-hover:scale-125 transition-transform" /> Commit to Curriculum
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
                                The curriculum builder defines the institutional knowledge base. Each subject added will be available for mapping and automated scheduling.
                            </p>
                        </div>

                        <div className="bg-slate-50 p-10 rounded-[3rem] border border-slate-100 flex flex-col items-center justify-center text-center">
                            <div className="h-16 w-16 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm mb-6">
                                <LuBookOpen className="h-8 w-8" />
                            </div>
                            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">Institutional Catalog</p>
                            <p className="text-slate-500 text-sm mt-3 font-medium">Define subjects precisely to ensure automated scheduling accuracy.</p>
                        </div>
                    </aside>
                </div>
            ) : (
                <div className="bg-white p-12 rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                        <div>
                            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Bulk Intake</h2>
                            <p className="text-slate-400 text-xs font-black uppercase tracking-widest mt-1">Create curriculum records via CSV</p>
                        </div>
                        <div className="flex gap-4">
                            <button
                                onClick={downloadTemplate}
                                className="bg-white border border-slate-200 text-slate-600 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-sm flex items-center gap-2 active:scale-95 hover:bg-slate-50 transition-all"
                            >
                                <LuDownload className="h-4 w-4" /> Template
                            </button>
                            <label className="cursor-pointer bg-slate-900 text-white px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-black transition-all shadow-xl shadow-slate-200 active:scale-95 flex items-center gap-2">
                                <LuUpload className="h-4 w-4 text-blue-400" /> Intake File
                                <input
                                    type="file"
                                    accept=".csv,.txt"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files[0];
                                        if (file) {
                                            const reader = new FileReader();
                                            reader.onload = (event) => setBulkText(event.target.result);
                                            reader.readAsText(file);
                                        }
                                    }}
                                />
                            </label>
                        </div>
                    </div>

                    <div className="space-y-10">
                        <div className="relative group">
                            <textarea
                                value={bulkText}
                                onChange={(e) => setBulkText(e.target.value)}
                                placeholder="Subject Name, Course Name, Semester, Weekly Load, Subject Type, Lab Duration..."
                                className="w-full h-80 bg-slate-50 border-none rounded-[2.5rem] px-10 py-8 text-sm font-mono font-bold text-slate-700 focus:ring-4 focus:ring-indigo-500/5 transition-all outline-none resize-none"
                            />
                            <div className="absolute right-8 bottom-8 h-12 w-12 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-xl opacity-0 group-focus-within:opacity-100 transition-opacity">
                                <LuFileSpreadsheet className="h-6 w-6" />
                            </div>
                        </div>

                        <div className="bg-blue-50 p-8 rounded-[2.5rem] border border-blue-100/50">
                            <div className="flex justify-between items-center mb-6">
                                <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.3em] flex items-center gap-2">
                                    <LuTriangleAlert className="h-4 w-4" /> System Rules
                                </h4>
                                {progress.total > 0 && (
                                    <span className="text-[10px] font-black text-white bg-indigo-600 px-4 py-1.5 rounded-full animate-pulse shadow-lg shadow-indigo-100">
                                        In Progress: {progress.current} / {progress.total}
                                    </span>
                                )}
                            </div>
                            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[10px] text-blue-800/70 font-black uppercase tracking-widest">
                                <li className="flex items-center gap-3"><LuCircleCheck className="h-4 w-4 text-indigo-500" /> Header Detection Enabled</li>
                                <li className="flex items-center gap-3"><LuCircleCheck className="h-4 w-4 text-indigo-500" /> Automatic Program Mappings</li>
                                <li className="flex items-center gap-3"><LuCircleCheck className="h-4 w-4 text-indigo-500" /> Weekly period loading</li>
                                <li className="flex items-center gap-3"><LuCircleCheck className="h-4 w-4 text-indigo-500" /> Strict lab duration validation</li>
                            </ul>
                        </div>

                        <button
                            onClick={handleBulkEnroll}
                            disabled={isSubmitting}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-8 rounded-[2.5rem] font-black uppercase tracking-[0.5em] text-[10px] transition-all shadow-2xl shadow-indigo-100 disabled:opacity-20 flex items-center justify-center gap-6 group hover:-translate-y-1 active:scale-95"
                        >
                            {isSubmitting ? (
                                <>
                                    <LuActivity className="h-5 w-5 animate-spin" /> {progress.current} / {progress.total} Creating...
                                </>
                            ) : (
                                <>
                                    <LuUpload className="h-5 w-5 text-white group-hover:scale-125 transition-transform" /> Create {bulkText.split("\n").filter(l => l.trim() && !l.toLowerCase().includes("subject")).length} Subjects
                                </>
                            )}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
