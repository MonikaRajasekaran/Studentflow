"use client";

import React, { useMemo } from "react";

/**
 * Memoized cell component to prevent unnecessary re-renders
 */
const TimetableCell = React.memo(({ cell, slot }) => {
    const isBreak = slot.type !== 'session';

    if (isBreak) {
        return (
            <div className="bg-slate-50/50 border border-slate-100 border-dashed rounded-3xl flex flex-col items-center justify-center p-4">
                <span className="text-lg mb-1 opacity-40">{slot.type === 'break' ? '☕' : '🍱'}</span>
                <span className="text-[8px] font-black text-slate-300 uppercase tracking-[0.2em]">
                    {slot.name || slot.type}
                </span>
            </div>
        );
    }

    if (cell && (cell.isSession || (slot.type === 'session' && cell.id))) {
        const isLab = cell.subjectType === 'lab' || cell.type === 'lab';
        return (
            <div className={`h-full bg-white rounded-3xl p-4 border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_15px_45px_rgba(0,0,0,0.06)] hover:-translate-y-1 transition-all duration-500 flex flex-col justify-between group min-h-[130px] relative overflow-hidden`}>
                <div className={`absolute top-0 right-0 w-16 h-16 blur-2xl -mr-8 -mt-8 opacity-10 ${isLab ? "bg-indigo-600" : "bg-blue-600"}`}></div>
                <div className="relative z-10">
                    <div className="flex items-center gap-1.5 mb-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${isLab ? "bg-indigo-500 animate-pulse" : "bg-blue-500"}`}></div>
                        <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                            {(cell.subjectType || cell.type || "THEORY").toUpperCase()}
                        </span>
                    </div>
                    <div className="text-[12px] font-black text-slate-800 leading-[1.4] line-clamp-2 group-hover:text-blue-600 transition-colors">
                        {cell.name}
                    </div>
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-slate-50 relative z-10">
                    <div className="flex flex-col">
                        <span className="text-[9px] font-black text-slate-800 truncate leading-none">
                            {cell.facultyName || "TBD"}
                        </span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full min-h-[130px] rounded-3xl border-2 border-dashed border-slate-100 flex items-center justify-center bg-white/40 group hover:border-blue-200 hover:bg-blue-50/20 transition-all cursor-crosshair">
            <span className="text-[9px] font-black text-slate-200 uppercase tracking-[0.2em] group-hover:text-blue-300">Vacant</span>
        </div>
    );
});

TimetableCell.displayName = 'TimetableCell';

/**
 * Optimized TimetableGrid component
 * Prevents unnecessary re-renders and improves performance for large timetables
 */
const TimetableGrid = React.memo(function TimetableGrid({ table = [], config }) {
    const safeConfig = useMemo(() => config || {}, [config]);
    
    if (!table || table.length === 0) return (
        <div className="p-20 text-center bg-white/50 backdrop-blur-md rounded-[3rem] border-2 border-dashed border-slate-200">
            <div className="text-5xl mb-4 opacity-20">🗓️</div>
            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No schedule data to display</p>
        </div>
    );

    const workingDays = safeConfig.workingDays || 5;
    const days = useMemo(() => ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].slice(0, workingDays), [workingDays]);
    const slots = useMemo(() => safeConfig.slots || [], [safeConfig.slots]);
    
    const dayRows = useMemo(() => {
        return days.map((day, dIdx) => (
            <div key={day} className="grid grid-cols-[140px_1fr] items-stretch gap-4">
                <div className="bg-white border border-slate-100 rounded-3xl p-6 flex flex-col justify-center shadow-sm relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1 h-full bg-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <h3 className="text-sm font-black text-slate-800 tracking-tight">{day}</h3>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Academic Day</p>
                </div>

                <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${slots.length}, 1fr)` }}>
                    {slots.map((slot, sIdx) => (
                        <TimetableCell
                            key={`${dIdx}-${sIdx}`}
                            cell={table[dIdx]?.[sIdx]}
                            slot={slot}
                        />
                    ))}
                </div>
            </div>
        ));
    }, [days, slots, table]);

    return (
        <div className="w-full overflow-x-auto pb-6 custom-scrollbar">
            <div className="min-w-[1000px]">
                <div className="grid grid-cols-[140px_1fr] mb-6">
                    <div></div>
                    <div className="grid" style={{ gridTemplateColumns: `repeat(${slots.length}, 1fr)` }}>
                        {slots.map((slot, idx) => (
                            <div key={idx} className="px-2 text-center group">
                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1 group-hover:text-blue-600 transition-colors">
                                    {slot.type === 'session' ? `Slot ${idx + 1}` : slot.name || slot.type}
                                </div>
                                <div className="text-[9px] font-bold text-slate-300 bg-slate-50 py-1 rounded-lg">
                                    {slot.duration}m
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="space-y-4">
                    {dayRows}
                </div>
            </div>
        </div>
    );
});

TimetableGrid.displayName = 'TimetableGrid';

export default TimetableGrid;