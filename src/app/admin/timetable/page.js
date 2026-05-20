"use client";

import { useState, useEffect } from "react";
import { getSubjects } from "@/services/subject.service";
import { getClasses } from "@/services/class.service";
import { getAllTimetables, saveTimetable } from "@/services/timetable.service";
import { getBatches } from "@/services/batch.service";
import { getDepartments } from "@/services/department.service";
import { getMappingsByClass } from "@/services/mapping.service";
import { getFaculty } from "@/services/faculty.service";
import { getTimetableConfig } from "@/services/settings.service";
import { generateTimetable } from "@/utils/constraintScheduler";
import TimetableGrid from "@/components/timetable/timetableGrid";
import { useAuth } from "@/providers/authProvider";
import { Skeleton, CardSkeleton } from "@/components/ui/Skeleton";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuSettings,
    LuFolder,
    LuZap,
    LuPrinter,
    LuSave,
    LuCalendar,
    LuChevronDown,
    LuActivity
} from "react-icons/lu";

export default function TimetablePage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();

    const [table, setTable] = useState([]);
    const [config, setConfig] = useState(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [generationProgress, setGenerationProgress] = useState(0);
    const [classes, setClasses] = useState([]);
    const [batches, setBatches] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [selectedClassId, setSelectedClassId] = useState("");
    const [isInitialLoad, setIsInitialLoad] = useState(true);

    async function load() {
        if (!user) return;
        try {
            const [cls, batchList, depts] = await Promise.all([
                getClasses(user.orgId),
                getBatches(user.orgId),
                getDepartments(user.orgId)
            ]);
            setClasses(cls);
            setBatches(batchList);
            setDepartments(depts);
        } finally {
            setIsInitialLoad(false);
        }
    }

    useEffect(() => {
        if (user) load();
    }, [user]);

    useEffect(() => {
        if (!authLoading && !user) router.push("/");
    }, [user, authLoading, router]);

    async function generate(options = {}) {
        if (!user || !selectedClassId) {
            Notiflix.Notify.warning("Please select a class to generate a timetable.");
            return;
        }

        setIsGenerating(true);
        setGenerationProgress(0);
        if (!options.isRetry) setTable([]);

        try {
            const selectedClass = classes.find(c => c.id === selectedClassId);
            const classYear = selectedClass?.year || "default";

            const [subjects, maps, facList, existingSchedules, fetchedConfig] = await Promise.all([
                getSubjects(user.orgId, {
                    courseId: selectedClass?.courseId,
                    semester: selectedClass?.semester
                }),
                getMappingsByClass(user.orgId, selectedClassId),
                getFaculty(user.orgId),
                getAllTimetables(user.orgId, { isActive: true }),
                getTimetableConfig(user.orgId, classYear)
            ]);

            setConfig(fetchedConfig);

            if (subjects.length === 0) {
                Notiflix.Notify.failure("No subjects found for this class. Please add subjects first.");
                setIsGenerating(false);
                return;
            }

            const otherSchedules = existingSchedules.filter(s => s.classId !== selectedClassId);

            let merged = subjects.map(s => {
                let map = maps.find(m => m.subjectId === s.id || m.subjectId === s.subjectId);
                const facObj = facList.find(f => f.id === map?.facultyId);

                return {
                    id: s.id,
                    name: s.subjectName || s.name,
                    type: s.subjectType,
                    units: s.weeklyPeriods || s.units || 4,
                    labDuration: s.labDuration || 2,
                    maxDailyPeriods: s.maxDailyPeriods || (s.subjectType === 'lab' ? (s.labDuration || 2) : 2),
                    facultyName: facObj ? facObj.name : "TBD",
                    facultyId: map?.facultyId || null
                };
            });

            const totalRequiredPeriods = merged.reduce((sum, s) => {
                if (s.type === 'lab') {
                    const duration = s.labDuration || 2;
                    return sum + Math.floor(s.units / duration) * duration;
                }
                return sum + s.units;
            }, 0);

            const schedulerConfig = {
                ...fetchedConfig,
                maxIterations: options.isRetry ? 300000 : 100000,
                seed: options.isRetry ? Math.random() + 0.1 : Math.random()
            };

            const result = await generateTimetable(merged, otherSchedules, schedulerConfig, (p) => {
                setGenerationProgress(p);
            });

            if (result.error) {
                Notiflix.Report.failure(
                    "Generation Failed",
                    result.error + "<br><br>Tip: Increase slots per day or reduce weekly periods in Curriculum Inventory.",
                    "Understand"
                );
                setTable([]);
                return;
            }

            setTable(result);

            const filledSlots = result.flat().filter(x => x?.isSession).length;
            if (filledSlots < totalRequiredPeriods && totalRequiredPeriods > 0) {
                Notiflix.Confirm.show(
                    'Optimization Warning',
                    `Only ${filledSlots}/${totalRequiredPeriods} periods could be fitted without conflicts. Retry with deeper search?`,
                    'Retry',
                    'Keep Draft',
                    () => {
                        generate({ isRetry: true });
                    }
                );
            }
        } catch (error) {
            Notiflix.Notify.failure("System Error: " + error.message);
        } finally {
            setIsGenerating(false);
        }
    }

    async function handleSave() {
        if (!user || table.length === 0 || !selectedClassId) return;
        setIsSaving(true);
        try {
            const cls = classes.find(c => c.id === selectedClassId);
            await saveTimetable(table, user.orgId, selectedClassId, {
                batchId: cls?.batchId,
                year: cls?.year,
                semester: cls?.semester,
                academicYear: cls?.academicYear
            });
            Notiflix.Notify.success("Timetable successfully synchronized with database!");
        } catch (error) {
            Notiflix.Notify.failure("Error synchronizing timetable: " + error.message);
        } finally {
            setIsSaving(false);
        }
    }

    if (authLoading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-blue-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Opening the timetable studio...</p>
        </div>
    );
    if (!user) return null;

    const selectedClassObj = classes.find(c => c.id === selectedClassId);

    return (
        <div className="container max-w-6xl pb-20">
            <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div className="text-left">
                    <h1 className="text-5xl font-black text-slate-900 mb-2 tracking-tight">Schedule Studio</h1>
                    <p className="text-slate-500 font-medium italic">Intelligent scheduling with conflict protection</p>
                </div>
                <div className="flex gap-3">
                    <Link href="/admin/settings/timetable" className="bg-white text-slate-600 border border-slate-200 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-slate-50 transition-all flex items-center gap-2">
                        <LuSettings className="h-3.5 w-3.5" /> Settings
                    </Link>
                    <Link href="/admin/timetable/list" className="bg-slate-900 text-white px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-black transition-all flex items-center gap-2 shadow-xl shadow-slate-200">
                        <LuFolder className="h-3.5 w-3.5" /> Saved Schedules
                    </Link>
                </div>
            </header>

            {isInitialLoad ? (
                <CardSkeleton />
            ) : (
                <div className="card p-10 bg-gradient-to-br from-slate-900 to-blue-950 text-white border-none shadow-[0_30px_70px_rgba(0,0,0,0.1)] mb-10 overflow-hidden relative rounded-[3rem] animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/20 blur-[100px] -mr-32 -mt-32 rounded-full"></div>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end relative z-10">
                        <div className="md:col-span-8 space-y-4">
                            <label className="text-[10px] font-black text-blue-300 uppercase tracking-[0.3em] ml-1 flex items-center gap-2">
                                <LuCalendar className="h-3 w-3" /> Target Class Selection
                            </label>
                            <div className="relative group">
                                <select
                                    className="w-full bg-white/10 border border-white/20 text-white font-bold h-16 rounded-2xl focus:bg-white/20 px-6 appearance-none shadow-inner text-lg outline-none transition-all group-hover:border-white/40 cursor-pointer"
                                    value={selectedClassId}
                                    onChange={(e) => {
                                        setSelectedClassId(e.target.value);
                                        setTable([]);
                                    }}
                                >
                                    <option className="text-slate-900" value="">Select a Class to proceed</option>
                                    {classes.map(c => {
                                        let deptId = c.departmentId || batches.find(b => b.id === c.batchId)?.departmentId;
                                        const dept = departments.find(d => d.id === deptId);
                                        return (
                                            <option className="text-slate-900 font-medium" value={c.id} key={c.id}>
                                                {dept ? `${dept.name} - ` : ""}{c.name}
                                            </option>
                                        );
                                    })}
                                </select>
                                <LuChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-white/50 pointer-events-none group-hover:text-white transition-colors" />
                            </div>
                        </div>

                        <div className="md:col-span-4">
                            <button
                                onClick={() => generate()}
                                disabled={isGenerating || !selectedClassId}
                                className="w-full h-16 bg-white text-slate-900 hover:bg-blue-50 font-black uppercase tracking-[0.2em] rounded-2xl shadow-2xl transition-all disabled:opacity-50 flex flex-col items-center justify-center gap-1 text-[10px] relative overflow-hidden active:scale-95"
                            >
                                {isGenerating ? (
                                    <>
                                        <span className="relative z-10 animate-pulse">Creating your timetable... {generationProgress}%</span>
                                        <div
                                            className="absolute bottom-0 left-0 h-1 bg-blue-600 transition-all duration-300"
                                            style={{ width: `${generationProgress}%` }}
                                        ></div>
                                    </>
                                ) : (
                                    <span className="flex items-center gap-3">
                                        <LuZap className="h-4 w-4 text-blue-600" /> Build Schedule
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {table.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-40 bg-white/40 backdrop-blur-sm border border-slate-100 rounded-[4rem] opacity-70 animate-in fade-in duration-1000 shadow-sm">
                    <LuCalendar className="h-24 w-24 mb-8 text-slate-200" />
                    <h2 className="text-2xl font-black text-slate-400 mb-2 tracking-tight">Studio Idle</h2>
                    <p className="text-slate-400 text-center max-w-sm font-medium">Select a class to initiate the constraint building sequence.</p>
                </div>
            ) : (
                <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                    <div className="flex items-center justify-between mb-10 px-4">
                        <div>
                            <h2 className="mb-1 text-3xl font-black text-slate-900 tracking-tight">Draft Schedule</h2>
                            <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.3em] flex items-center gap-2">
                                <span className="h-1.5 w-1.5 rounded-full bg-blue-600 animate-ping"></span>
                                {selectedClassObj?.name} • Sec {selectedClassObj?.section}
                            </p>
                        </div>
                        <div className="flex gap-4">
                            <button 
                                onClick={async () => {
                                    const { exportTimetableToPDF } = await import("@/utils/pdfGenerator");
                                    exportTimetableToPDF(table, selectedClassObj?.name || "Draft", selectedClassObj?.section || "A", config);
                                }}
                                className="bg-white text-slate-700 border border-slate-200 px-8 py-4 hover:bg-slate-50 shadow-sm text-[10px] font-black uppercase tracking-[0.2em] rounded-2xl transition-all flex items-center gap-3 active:scale-95"
                            >
                                <LuPrinter className="h-4 w-4" /> Export PDF
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={isSaving}
                                className="bg-slate-900 text-white px-8 py-4 hover:shadow-2xl hover:shadow-slate-200 shadow-xl text-[10px] font-black uppercase tracking-[0.2em] rounded-2xl transition-all flex items-center gap-3 active:scale-95"
                            >
                                {isSaving ? "Saving to cloud..." : <><LuSave className="h-4 w-4" /> Save to Database</>}
                            </button>
                        </div>
                    </div>
                    <div className="bg-white p-8 rounded-[4rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50 overflow-x-auto">
                        <TimetableGrid table={table} config={config} />
                    </div>
                </div>
            )}
        </div>
    );
}
