"use client";

import { LuUser, LuLayers, LuFingerprint, LuMail, LuLock, LuPhone, LuActivity, LuCircleCheck } from "react-icons/lu";

export default function SingleEnrollmentForm({ form, handleChange, createStudent, isSubmitting }) {
    return (
        <div className="bg-white p-12 rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50">
            <h2 className="text-2xl font-black text-slate-900 mb-10 flex items-center gap-4">
                <span className="bg-blue-600 text-white h-10 w-10 rounded-2xl flex items-center justify-center text-xs shadow-lg shadow-blue-100">01</span>
                Personal Identity
            </h2>
            <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Full Legal Name</label>
                        <div className="relative">
                            <LuUser className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-blue-500/30" />
                            <input name="name" value={form.name} placeholder="Alex Johnson" onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-14 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                        </div>
                    </div>
                    <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Roll Number</label>
                        <div className="relative">
                            <LuLayers className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-blue-500/30" />
                            <input name="rollNo" value={form.rollNo} placeholder="45" onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-14 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Institutional student ID</label>
                        <div className="relative">
                            <LuFingerprint className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-blue-500/30" />
                            <input name="studentId" value={form.studentId} placeholder="STU-2024-XXX" onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-14 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                        </div>
                    </div>
                    <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Primary Email Address</label>
                        <div className="relative">
                            <LuMail className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-blue-500/30" />
                            <input name="email" value={form.email} placeholder="alex@student.com" onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-14 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                        </div>
                    </div>
                </div>
                <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Account Access Key</label>
                    <div className="relative">
                        <LuLock className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-blue-500/30" />
                        <input name="password" value={form.password} type="password" placeholder="••••••••" onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-14 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                    </div>
                </div>

                <h2 className="text-2xl font-black text-slate-900 pt-12 mt-12 border-t border-slate-50 flex items-center gap-4">
                    <span className="bg-slate-200 text-slate-600 h-10 w-10 rounded-2xl flex items-center justify-center text-xs shadow-sm">02</span>
                    Guardian Context
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Parent / Guardian Name</label>
                        <input name="parentName" value={form.parentName} placeholder="Michael Johnson" onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-8 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                    </div>
                    <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Guardian Contact Phone</label>
                        <div className="relative">
                            <LuPhone className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-blue-500/30" />
                            <input name="parentPhone" value={form.parentPhone} placeholder="+91 XXXXX XXXXX" onChange={handleChange} className="w-full bg-slate-50 border-none rounded-2xl px-14 py-5 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                        </div>
                    </div>
                </div>

                <button
                    onClick={createStudent}
                    disabled={isSubmitting}
                    className="w-full mt-12 bg-slate-900 hover:bg-black text-white py-8 rounded-[2.5rem] font-black uppercase tracking-[0.5em] text-[10px] transition-all shadow-2xl shadow-slate-200 disabled:opacity-20 flex items-center justify-center gap-6 group hover:-translate-y-1 active:scale-95"
                >
                    {isSubmitting ? (
                        <>
                            <LuActivity className="h-5 w-5 animate-spin" /> Saving enrollment...
                        </>
                    ) : (
                        <>
                            <LuCircleCheck className="h-5 w-5 text-blue-400 group-hover:scale-125 transition-transform" /> Confirm Enrollment
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
