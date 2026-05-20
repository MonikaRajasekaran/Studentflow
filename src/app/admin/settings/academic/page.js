"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { getAcademicSettings, updateAcademicSettings } from "@/services/settings.service";
import { getPromotionPreview, runPromotion } from "@/services/promotion.service";
import { getBatches } from "@/services/batch.service";
import { useRouter } from "next/navigation";
import Notiflix from "notiflix";
import {
    LuCalendarDays,
    LuArrowRightLeft,
    LuActivity,
    LuSave,
    LuHistory,
    LuGraduationCap,
    LuSparkles,
    LuInfo
} from "react-icons/lu";

export default function AcademicSettingsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [settings, setSettings] = useState({
        academicYear: new Date().getFullYear(),
        semesterInYear: 1,
        promotionCompleted: false
    });
    const [promotionPreview, setPromotionPreview] = useState([]);
    const [availableYears, setAvailableYears] = useState([]);
    const [selectedBatchYear, setSelectedBatchYear] = useState(new Date().getFullYear());
    const [isSaving, setIsSaving] = useState(false);
    const [isPromoting, setIsPromoting] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/");
        }
    }, [user, authLoading, router]);

    useEffect(() => {
        async function load() {
            if (!user) return;
            try {
                const [data, batches] = await Promise.all([
                    getAcademicSettings(user.orgId),
                    getBatches(user.orgId)
                ]);
                if (data) setSettings(data);
                
                // Extract unique years from batches
                const years = [...new Set(batches.map(b => b.startYear))].sort((a, b) => b - a);
                setAvailableYears(years);
            } catch (error) {
                Notiflix.Notify.failure("Failed to sync institutional settings");
            } finally {
                setIsLoading(false);
            }
        }
        load();
    }, [user]);

    useEffect(() => {
        async function updatePreview() {
            if (!user || !settings.academicYear) return;
            try {
                const previewData = await getPromotionPreview(
                    user.orgId, 
                    selectedBatchYear, 
                    settings.academicYear, 
                    settings.semesterInYear
                );
                setPromotionPreview(previewData);
            } catch (error) {
                console.error("Preview Update Failed:", error);
            }
        }
        updatePreview();
    }, [user, selectedBatchYear, settings.academicYear, settings.semesterInYear]);

    async function handleSave() {
        if (!user) return;
        setIsSaving(true);
        try {
            await updateAcademicSettings(user.orgId, settings);
            Notiflix.Notify.success("Institutional Academic Cycle Synchronized!");
        } catch (error) {
            Notiflix.Notify.failure("Synchronization Failed: " + error.message);
        } finally {
            setIsSaving(false);
        }
    }

    async function handlePromote() {
        if (!user) return;
        Notiflix.Confirm.show(
            'Confirm Promotion',
            'This will permanently upgrade student semesters and mark final year students as complete. Proceed?',
            'Promote',
            'Cancel',
            async () => {
                setIsPromoting(true);
                try {
                    const result = await runPromotion(user.orgId, selectedBatchYear, settings.academicYear, settings.semesterInYear);
                    Notiflix.Notify.success(`Promotion Completed for Batch ${selectedBatchYear}! ${result.data?.promoted || 0} promoted.`);
                    
                    // Critical: Sync local state with the new institutional baseline
                    const updatedSettings = await getAcademicSettings(user.orgId);
                    if (updatedSettings) setSettings(updatedSettings);

                    // Refresh preview for the next phase
                    const previewData = await getPromotionPreview(user.orgId, selectedBatchYear, updatedSettings.academicYear, updatedSettings.semesterInYear);
                    setPromotionPreview(previewData);
                } catch (error) {
                    Notiflix.Notify.failure("Promotion Failed: " + error.message);
                } finally {
                    setIsPromoting(false);
                }
            }
        );
    }

    if (authLoading || isLoading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-blue-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Syncing Global State...</p>
        </div>
    );

    return (
        <div className="container max-w-4xl mx-auto px-6 py-12">
            <header className="mb-12 animate-in fade-in slide-in-from-top-4 duration-700">
                <div className="flex items-center gap-4 mb-2">
                    <div className="bg-slate-900 h-10 w-10 rounded-2xl flex items-center justify-center shadow-xl shadow-slate-200">
                        <LuCalendarDays className="h-5 w-5 text-blue-400" />
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Academic Lifecycle</h1>
                </div>
                <p className="text-slate-500 font-bold italic ml-14 text-sm">Control the institutional timeline and global promotion logic</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                {/* Main Controller */}
                <div className="md:col-span-7 space-y-8 animate-in fade-in slide-in-from-left-8 duration-1000">
                    <div className="bg-white p-10 rounded-[2.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50 relative overflow-hidden group">
                        <LuSparkles className="absolute -right-4 -top-4 h-24 w-24 text-blue-500 opacity-[0.03] group-hover:rotate-12 transition-transform duration-1000" />
                        
                        <div className="space-y-10 relative z-10">
                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] ml-2 flex items-center gap-2">
                                    <LuHistory className="h-3 w-3" /> Active Academic Year
                                </label>
                                <div className="relative">
                                    <input 
                                        type="number" 
                                        value={settings.academicYear}
                                        onChange={(e) => setSettings({...settings, academicYear: Number(e.target.value)})}
                                        className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-2xl font-black text-slate-900 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none"
                                        placeholder="2024"
                                    />
                                    <span className="absolute right-8 top-1/2 -translate-y-1/2 text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg uppercase tracking-widest">Global Root</span>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] ml-2 flex items-center gap-2">
                                    <LuArrowRightLeft className="h-3 w-3" /> Semester Phase
                                </label>
                                <div className="grid grid-cols-2 gap-4">
                                    <button 
                                        onClick={() => setSettings({...settings, semesterInYear: 1})}
                                        className={`py-6 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] transition-all flex flex-col items-center gap-3 border-2 ${settings.semesterInYear === 1 ? "bg-blue-600 border-blue-600 text-white shadow-xl shadow-blue-100" : "bg-slate-50 border-transparent text-slate-400 hover:bg-slate-100"}`}
                                    >
                                        <span className="text-xl">ODD</span>
                                        <span className="opacity-60 text-[8px]">Term 01</span>
                                    </button>
                                    <button 
                                        onClick={() => setSettings({...settings, semesterInYear: 2})}
                                        className={`py-6 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] transition-all flex flex-col items-center gap-3 border-2 ${settings.semesterInYear === 2 ? "bg-indigo-600 border-indigo-600 text-white shadow-xl shadow-indigo-100" : "bg-slate-50 border-transparent text-slate-400 hover:bg-slate-100"}`}
                                    >
                                        <span className="text-xl">EVEN</span>
                                        <span className="opacity-60 text-[8px]">Term 02</span>
                                    </button>
                                </div>
                            </div>

                            <button
                                onClick={handleSave}
                                disabled={isSaving}
                                className="w-full bg-slate-900 hover:bg-black text-white py-6 rounded-2xl font-black uppercase tracking-[0.4em] text-[10px] transition-all shadow-2xl shadow-slate-200 flex items-center justify-center gap-4 group active:scale-95 disabled:opacity-20"
                            >
                                {isSaving ? (
                                    <LuActivity className="h-4 w-4 animate-spin" />
                                ) : (
                                    <>
                                        <LuSave className="h-4 w-4 text-blue-400 group-hover:scale-125 transition-transform" /> Sync Institutional Timeline
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Promotion Action */}
                    <div className="bg-white p-10 rounded-[2.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="h-10 w-10 shrink-0 bg-indigo-50 rounded-xl flex items-center justify-center shadow-sm border border-indigo-100">
                                <LuGraduationCap className="h-5 w-5 text-indigo-500" />
                            </div>
                             <div>
                                <h3 className="text-xl font-black text-slate-900 leading-tight">Batch Promotion</h3>
                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Status: READY FOR PROMOTION</p>
                            </div>
                        </div>

                        {/* Batch Selector */}
                        <div className="mb-8 space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-1">Select Intake Batch Year</label>
                            <select 
                                value={selectedBatchYear}
                                onChange={(e) => setSelectedBatchYear(Number(e.target.value))}
                                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 font-black text-slate-700 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all appearance-none cursor-pointer"
                            >
                                {availableYears.length > 0 ? (
                                    availableYears.map(year => (
                                        <option key={year} value={year}>{year} Intake Batch</option>
                                    ))
                                ) : (
                                    <option value={new Date().getFullYear()}>{new Date().getFullYear()} Batch</option>
                                )}
                            </select>
                            <p className="text-[9px] text-slate-400 font-medium italic ml-1">* Only students belonging to the selected intake year will be promoted.</p>
                        </div>

                        {promotionPreview.length > 0 && (
                            <div className="space-y-3 mb-8">
                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Transition Preview</h4>
                                <div className="space-y-2">
                                    {promotionPreview.map((preview, i) => (
                                        <div key={i} className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-xl px-5 py-3">
                                            <div className="flex items-center gap-3">
                                                <span className="font-black text-slate-700 text-sm">Sem {preview.currentSemester}</span>
                                                <LuArrowRightLeft className="h-3 w-3 text-slate-300" />
                                                <span className="font-black text-blue-600 text-sm">
                                                    {preview.nextSemester === "Completed" ? "Completed" : `${preview.nextSemester}`}
                                                </span>
                                            </div>
                                            <span className="text-[10px] uppercase font-black tracking-widest text-slate-400 bg-white px-2 py-1 rounded-md shadow-sm border border-slate-100">
                                                {preview.studentCount} Students
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {promotionPreview.length === 0 && (
                            <div className="bg-slate-50 p-6 rounded-2xl mb-8 text-center border text-slate-500 font-bold text-xs uppercase tracking-widest">
                                No eligible students to promote.
                            </div>
                        )}

                        <button
                            onClick={handlePromote}
                            disabled={isPromoting || promotionPreview.length === 0}
                            className={`w-full py-6 rounded-2xl font-black uppercase tracking-[0.3em] text-[10px] transition-all flex items-center justify-center gap-4 group active:scale-95 disabled:opacity-50 disabled:active:scale-100 bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl shadow-indigo-200`}
                        >
                            {isPromoting ? (
                                <LuActivity className="h-4 w-4 animate-spin" />
                            ) : (
                                <>
                                    Execute Batch Promotion <LuArrowRightLeft className="h-4 w-4 opacity-50 group-hover:scale-x-125 transition-transform" />
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Impact Analysis */}
                <div className="md:col-span-5 space-y-6 animate-in fade-in slide-in-from-right-8 duration-1000">
                    <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-200/50">
                        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                            <LuInfo className="h-4 w-4 text-blue-500" /> Lifecycle Impact
                        </h3>
                        <div className="space-y-6">
                            <div className="flex gap-4">
                                <div className="h-10 w-10 shrink-0 bg-white rounded-xl flex items-center justify-center shadow-sm border border-slate-100">
                                    <LuGraduationCap className="h-5 w-5 text-indigo-500" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-black text-slate-800 leading-tight">Dynamic Promotion</h4>
                                    <p className="text-[10px] text-slate-500 font-bold mt-1 uppercase tracking-tight">Changes to these values will instantly update the current year and semester for all {settings.academicYear} cohorts.</p>
                                </div>
                            </div>
                            <div className="flex gap-4">
                                <div className="h-10 w-10 shrink-0 bg-white rounded-xl flex items-center justify-center shadow-sm border border-slate-100">
                                    <LuArrowRightLeft className="h-5 w-5 text-blue-500" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-black text-slate-800 leading-tight">Mapping Sync</h4>
                                    <p className="text-[10px] text-slate-500 font-bold mt-1 uppercase tracking-tight">Staff mappings will automatically realign subjects based on the new term phase.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-blue-600 p-8 rounded-[2.5rem] text-white shadow-xl shadow-blue-100 relative overflow-hidden">
                        <LuCalendarDays className="absolute -right-4 -bottom-4 h-24 w-24 opacity-10" />
                        <h4 className="text-[9px] font-black uppercase tracking-[0.3em] opacity-60 mb-1">System State</h4>
                        <div className="text-3xl font-black tracking-tighter">
                            {settings.academicYear} • {settings.semesterInYear === 1 ? "ODD" : "EVEN"}
                        </div>
                        <p className="text-[8px] font-black uppercase tracking-widest mt-4 opacity-40">Institutional Baseline</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
