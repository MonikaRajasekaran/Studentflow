// e:\attendance-system\src\app\admin\settings\timetable\page.js

"use client";

import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/providers/authProvider";
import { getTimetableConfig, updateTimetableConfig } from "@/services/settings.service";
import { useRouter } from "next/navigation";
import Notiflix from "notiflix";
import {
    LuClock,
    LuCalendar,
    LuActivity,
    LuPlus,
    LuCoffee,
    LuTrash2,
    LuChevronUp,
    LuChevronDown,
    LuPenTool,
    LuLightbulb,
    LuSettings,
    LuRefreshCw,
    LuLayoutGrid,
    LuTimer
} from "react-icons/lu";

export default function TimetableSettingsPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [config, setConfig] = useState(null);
    const [selectedYear, setSelectedYear] = useState("default");
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!loading && !user) router.push("/");
    }, [user, loading, router]);

    useEffect(() => {
        async function fetchConfig() {
            if (user && user.orgId) {
                try {
                    const data = await getTimetableConfig(user.orgId, selectedYear);
                    setConfig(data);
                } catch (error) {
                    console.error("Config fetch failed:", error);
                }
            }
        }
        if (!loading) fetchConfig();
    }, [user, selectedYear, loading]);

    // Calculate time slots for visualization
    const projectedSlots = useMemo(() => {
        if (!config || !config.slots) return [];

        let currentTime = new Date(`2024-01-01T${config.startTime || "09:00"}:00`);

        return config.slots.map(slot => {
            const start = new Date(currentTime);
            const duration = slot.duration || config.sessionDuration;
            currentTime.setMinutes(currentTime.getMinutes() + duration);
            const end = new Date(currentTime);

            return {
                ...slot,
                startTime: start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                endTime: end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
        });
    }, [config]);

    const stats = useMemo(() => {
        if (!config || !config.slots) return { sessions: 0, totalMins: 0 };
        return {
            sessions: config.slots.filter(s => s.type === 'session').length,
            totalMins: config.slots.reduce((acc, s) => acc + (s.duration || config.sessionDuration), 0)
        };
    }, [config]);

    async function handleSave() {
        // VALIDATION
        if (stats.sessions === 0) {
            Notiflix.Notify.warning("At least one academic session slot is required to generate a timetable.");
            return;
        }
        if (config.maxTeacherPeriodsPerDay < 1) {
            Notiflix.Notify.warning("Max teacher load must be at least 1 session per day.");
            return;
        }

        setIsSaving(true);
        try {
            await updateTimetableConfig(user.orgId, config, selectedYear);
            Notiflix.Report.success(
                "Blueprint Updated Successfully",
                "The institutional schedule structure has been successfully updated. The generator will now respect these timings.",
                "Excellent"
            );
        } catch (error) {
            Notiflix.Notify.failure("System Error: " + error.message);
        } finally {
            setIsSaving(false);
        }
    }

    const addSlot = (type = "session") => {
        const nextIndex = config.slots.length + 1;
        const duration = type === 'session' ? config.sessionDuration : (type === 'lunch' ? 45 : 15);
        setConfig({
            ...config,
            slots: [...config.slots, {
                index: nextIndex,
                type,
                name: type === 'session' ? "" : type.toUpperCase(),
                duration: duration
            }]
        });
        Notiflix.Notify.info(`Added ${type} slot to sequence`);
    };

    const updateSlot = (index, field, value) => {
        let finalValue = value;
        if (field === "duration") {
            finalValue = Math.max(5, Math.min(240, value || 5));
        }
        const newSlots = config.slots.map((s, i) => i === index ? { ...s, [field]: finalValue } : s);
        setConfig({ ...config, slots: newSlots });
    };

    const moveSlot = (index, direction) => {
        const newIndex = direction === 'up' ? index - 1 : index + 1;
        if (newIndex < 0 || newIndex >= config.slots.length) return;

        const newSlots = [...config.slots];
        const temp = newSlots[index];
        newSlots[index] = newSlots[newIndex];
        newSlots[newIndex] = temp;

        const updatedSlots = newSlots.map((slot, i) => ({
            ...slot,
            index: i + 1
        }));

        setConfig({ ...config, slots: updatedSlots });
    };

    const removeSlot = (index) => {
        const newSlots = config.slots.filter((_, i) => i !== index).map((s, i) => ({ ...s, index: i + 1 }));
        setConfig({ ...config, slots: newSlots });
        Notiflix.Notify.info("Temporal slot removed");
    };

    if (!config) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuRefreshCw className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-black text-slate-400 uppercase tracking-[0.3em] text-[10px] animate-pulse">Starting scheduling engine...</p>
        </div>
    );

    return (
        <div className="container max-w-5xl pb-20 px-4">
            <header className="mb-12 animate-in fade-in slide-in-from-top-4 duration-700">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">
                    <div>
                        <h1 className="text-6xl font-black text-slate-900 tracking-tight">Day Blueprint</h1>
                        <p className="text-slate-500 font-medium italic mt-2">Institutional schedule blueprint settings</p>
                    </div>
                    <div className="flex bg-slate-100 p-1.5 rounded-[1.5rem] shadow-inner">
                        {["default", "1", "2", "3", "4"].map(y => (
                            <button
                                key={y}
                                onClick={() => setSelectedYear(y)}
                                className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${selectedYear === y ? 'bg-white text-slate-900 shadow-xl shadow-slate-200' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                {y === "default" ? "GLOBAL" : `YEAR ${y}`}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="card p-8 bg-indigo-600 text-white border-none shadow-[0_20px_50px_rgba(79,70,229,0.2)] rounded-[2.5rem] relative overflow-hidden group">
                        <LuActivity className="absolute top-4 right-4 h-12 w-12 opacity-10 group-hover:scale-125 transition-transform duration-500" />
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-2">Academic Capacity</p>
                        <h2 className="text-4xl font-black">{stats.sessions} Sessions</h2>
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mt-3 flex items-center gap-2">
                            Core Subject Allocation
                        </p>
                    </div>
                    <div className="card p-8 bg-slate-900 text-white border-none shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-[2.5rem] relative overflow-hidden group">
                        <LuClock className="absolute top-4 right-4 h-12 w-12 opacity-10 group-hover:scale-125 transition-transform duration-500" />
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-2">Daily Duration</p>
                        <h2 className="text-4xl font-black">{(stats.totalMins / 60).toFixed(1)} Hours</h2>
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mt-3 flex items-center gap-2">
                            Total time covered in the day
                        </p>
                    </div>
                    <div className="card p-8 bg-white border-slate-100 shadow-sm rounded-[2.5rem] relative overflow-hidden group">
                        <LuCalendar className="absolute top-4 right-4 h-12 w-12 text-slate-100 group-hover:scale-125 transition-transform duration-500" />
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Operation Days</p>
                        <select
                            className="text-4xl font-black p-0 border-none bg-transparent focus:ring-0 text-slate-900 outline-none appearance-none cursor-pointer"
                            value={config.workingDays}
                            onChange={(e) => setConfig({ ...config, workingDays: parseInt(e.target.value) })}
                        >
                            <option value={5}>5 Days</option>
                            <option value={6}>6 Days</option>
                        </select>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 mt-3">Standard academic week</p>
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                <main className="lg:col-span-2 space-y-6">
                    <div className="flex flex-col md:flex-row justify-between items-center px-8 mb-6 gap-4">
                        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] flex items-center gap-2">
                            <LuLayoutGrid className="h-3 w-3" /> Day Blueprint
                        </h3>
                        <div className="flex gap-4">
                            <button
                                onClick={() => addSlot('session')}
                                className="bg-slate-900 text-white px-6 py-3 rounded-2xl text-[9px] font-black uppercase tracking-[0.2em] hover:bg-black hover:shadow-xl hover:shadow-slate-200 transition-all flex items-center gap-3 active:scale-95"
                            >
                                <LuPlus className="h-3 w-3 text-indigo-400" /> Session
                            </button>
                            <button
                                onClick={() => addSlot('break')}
                                className="bg-white text-slate-600 border border-slate-200 px-6 py-3 rounded-2xl text-[9px] font-black uppercase tracking-[0.2em] hover:bg-slate-50 transition-all flex items-center gap-3 active:scale-95"
                            >
                                <LuCoffee className="h-3 w-3 text-amber-500" /> Break
                            </button>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {projectedSlots.map((slot, idx) => (
                            <div key={idx} className="group animate-in fade-in slide-in-from-right-8 duration-500" style={{ animationDelay: `${idx * 60}ms` }}>
                                <div className={`relative flex items-center gap-8 p-8 rounded-[3.5rem] border transition-all duration-500 ${slot.type === 'session' ? 'bg-white border-slate-100 shadow-sm hover:shadow-2xl hover:shadow-slate-100 hover:scale-[1.01]' :
                                        slot.type === 'lunch' ? 'bg-emerald-50/30 border-emerald-100/50 hover:shadow-xl hover:shadow-emerald-100/20' : 'bg-slate-50/50 border-slate-100 hover:shadow-xl hover:shadow-slate-200/50'
                                    }`}>
                                    {/* Reorder Actions */}
                                    <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-all duration-500 transform -translate-x-4 group-hover:translate-x-0">
                                        <button
                                            onClick={(e) => { e.preventDefault(); moveSlot(idx, 'up'); }}
                                            className="w-10 h-10 flex items-center justify-center rounded-2xl bg-white shadow-xl shadow-slate-100 border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 transition-all active:scale-90"
                                        >
                                            <LuChevronUp className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={(e) => { e.preventDefault(); moveSlot(idx, 'down'); }}
                                            className="w-10 h-10 flex items-center justify-center rounded-2xl bg-white shadow-xl shadow-slate-100 border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 transition-all active:scale-90"
                                        >
                                            <LuChevronDown className="h-4 w-4" />
                                        </button>
                                    </div>

                                    {/* Timing Visualization */}
                                    <div className="flex flex-col items-center min-w-[100px] py-1 border-r border-slate-100/50 pr-10">
                                        <span className="text-xs font-black text-slate-400 tracking-widest uppercase">{slot.startTime}</span>
                                        <div className="w-px h-10 bg-gradient-to-b from-slate-100 via-slate-200 to-slate-100 my-2"></div>
                                        <span className="text-xs font-black text-slate-900 tracking-widest uppercase">{slot.endTime}</span>
                                    </div>

                                    {/* Slot Details */}
                                    <div className="flex-1 flex items-center gap-4">
                                        <div className={`shrink-0 flex items-center justify-center min-w-[110px] h-10 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] border transition-all ${slot.type === 'session' ? 'bg-indigo-50 text-indigo-700 border-indigo-100 shadow-sm shadow-indigo-100/20' :
                                                slot.type === 'lunch' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'
                                            }`}>
                                            <select
                                                className="bg-transparent border-none py-0 pl-4 pr-2 focus:ring-0 cursor-pointer text-center w-full appearance-none outline-none font-black"
                                                value={slot.type}
                                                onChange={(e) => updateSlot(idx, "type", e.target.value)}
                                            >
                                                <option value="session">Session</option>
                                                <option value="break">Break</option>
                                                <option value="lunch">Lunch</option>
                                            </select>
                                        </div>
                                        <input
                                            type="text"
                                            placeholder="Activity Name (Optional)"
                                            className="bg-transparent border-none focus:ring-0 text-sm font-bold text-slate-500 placeholder:text-slate-300 w-full"
                                            value={slot.name || ""}
                                            onChange={(e) => updateSlot(idx, "name", e.target.value)}
                                        />
                                    </div>

                                    {/* Duration Control */}
                                    <div className="flex items-center gap-6">
                                        <div className="flex items-center gap-3 bg-white px-5 py-2.5 rounded-2xl border border-slate-100 shadow-inner group/input">
                                            <input
                                                type="number"
                                                className="w-14 text-center font-black text-base border-none p-0 focus:ring-0 text-slate-700 bg-transparent"
                                                value={slot.duration || config.sessionDuration}
                                                onChange={(e) => updateSlot(idx, "duration", parseInt(e.target.value))}
                                            />
                                            <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">min</span>
                                        </div>

                                        <button
                                            onClick={() => removeSlot(idx)}
                                            className="h-12 w-12 flex items-center justify-center rounded-2xl bg-white text-slate-300 hover:bg-rose-50 hover:text-rose-600 transition-all duration-500 border border-slate-100 shadow-sm hover:shadow-rose-100"
                                            title="Delete Slot"
                                        >
                                            <LuTrash2 className="h-5 w-5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="pt-16 px-4">
                        <button
                            onClick={handleSave}
                            disabled={isSaving}
                            className="w-full bg-slate-900 text-white py-8 rounded-[3rem] font-black uppercase tracking-[0.4em] text-[10px] shadow-[0_30px_100px_rgba(0,0,0,0.1)] hover:bg-black hover:-translate-y-2 active:translate-y-0 transition-all duration-500 disabled:opacity-50 active:scale-[0.98]"
                        >
                            {isSaving ? (
                                <span className="flex items-center justify-center gap-4">
                                    <LuRefreshCw className="animate-spin h-4 w-4" />
                                    Saving time settings...
                                </span>
                            ) : "Commit Daily Blueprint"}
                        </button>
                    </div>
                </main>

                <aside className="hidden lg:block animate-in fade-in slide-in-from-right-12 duration-1000">
                    <div className="sticky top-10 space-y-8">
                        <div className="card p-10 bg-indigo-50 border-none rounded-[3.5rem] shadow-xl shadow-indigo-100/20 relative overflow-hidden">
                            <LuLightbulb className="h-10 w-10 text-indigo-200 absolute -top-2 -right-2 rotate-12" />
                            <h4 className="text-indigo-900 font-black mb-6 flex items-center gap-3 text-lg">
                                About Blueprint
                            </h4>
                            <p className="text-sm text-indigo-700/80 leading-relaxed font-bold">
                                Your timetable engine is "Type-Aware". It will only attempt to place subjects in slots marked as <strong className="text-indigo-900 underline decoration-indigo-300 underline-offset-4 tracking-wider">Sessions</strong>.
                                <br /><br />
                                Use **Breaks** and **Lunch** to create "hard temporal constraints" where no scheduling can occur.
                            </p>
                        </div>

                        <div className="card p-10 bg-white border border-slate-100 rounded-[3.5rem] shadow-2xl shadow-slate-200/40">
                            <h4 className="text-slate-900 font-black mb-8 flex items-center gap-3 text-lg">
                                <LuSettings className="h-5 w-5 text-indigo-600" /> Academic Context
                            </h4>
                            <div className="space-y-8">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 flex items-center gap-2">
                                        <LuPenTool className="h-3 w-3" /> Campus Opening Time
                                    </label>
                                    <div className="relative group">
                                        <input
                                            type="time"
                                            className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-base font-black text-slate-800 shadow-inner outline-none focus:ring-2 focus:ring-indigo-500/10 transition-all group-hover:bg-white"
                                            value={config.startTime || "09:00"}
                                            onChange={(e) => setConfig({ ...config, startTime: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-3 pt-6 border-t border-slate-50">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 flex items-center gap-2">
                                        <LuTimer className="h-3 w-3" /> Base Session Unit
                                    </label>
                                    <div className="flex flex-col gap-4">
                                        <input
                                            type="range" min="30" max="120" step="5"
                                            className="w-full h-1.5 bg-slate-100 rounded-full appearance-none cursor-pointer accent-indigo-600"
                                            value={config.sessionDuration}
                                            onChange={(e) => setConfig({ ...config, sessionDuration: parseInt(e.target.value) })}
                                        />
                                        <div className="flex justify-between items-center px-1">
                                            <span className="text-[10px] font-black text-slate-300">30m</span>
                                            <span className="font-black text-indigo-600 text-2xl tracking-tighter">{config.sessionDuration}m</span>
                                            <span className="text-[10px] font-black text-slate-300">120m</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-3 pt-6 border-t border-slate-50">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 flex items-center gap-2">
                                        <LuActivity className="h-3 w-3" /> Max Load / Faculty
                                    </label>
                                    <div className="relative group">
                                        <input
                                            type="number" min="1" max="10"
                                            className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-base font-black text-slate-800 shadow-inner outline-none focus:ring-2 focus:ring-indigo-500/10 transition-all group-hover:bg-white"
                                            value={config.maxTeacherPeriodsPerDay || 6}
                                            onChange={(e) => setConfig({ ...config, maxTeacherPeriodsPerDay: parseInt(e.target.value) })}
                                        />
                                        <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-300 uppercase tracking-widest pointer-events-none">Units</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}
