"use client";

import { LuDownload, LuUpload, LuFileSpreadsheet, LuTriangleAlert, LuCircleCheck, LuActivity } from "react-icons/lu";

export default function BulkEnrollmentForm({ bulkText, setBulkText, handleBulkEnroll, isSubmitting, progress, downloadTemplate }) {
    return (
        <div className="bg-white p-12 rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Bulk Intake</h2>
                    <p className="text-slate-400 text-xs font-black uppercase tracking-widest mt-1">Synchronize institutional records via CSV</p>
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
                        placeholder="Name, RollNo, StudentID, Email, Password..."
                        className="w-full h-80 bg-slate-50 border-none rounded-[2.5rem] px-10 py-8 text-sm font-mono font-bold text-slate-700 focus:ring-4 focus:ring-blue-500/5 transition-all outline-none resize-none"
                    />
                    <div className="absolute right-8 bottom-8 h-12 w-12 bg-white rounded-2xl flex items-center justify-center text-blue-600 shadow-xl opacity-0 group-focus-within:opacity-100 transition-opacity">
                        <LuFileSpreadsheet className="h-6 w-6" />
                    </div>
                </div>

                <div className="bg-blue-50 p-8 rounded-[2.5rem] border border-blue-100/50">
                    <div className="flex justify-between items-center mb-6">
                        <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.3em] flex items-center gap-2">
                            <LuTriangleAlert className="h-4 w-4" /> System Constraints
                        </h4>
                        {progress.total > 0 && (
                            <span className="text-[10px] font-black text-white bg-blue-600 px-4 py-1.5 rounded-full animate-pulse shadow-lg shadow-blue-100">
                                In Progress: {progress.current} / {progress.total}
                            </span>
                        )}
                    </div>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[10px] text-blue-800/70 font-black uppercase tracking-widest">
                        <li className="flex items-center gap-3"><LuCircleCheck className="h-4 w-4 text-blue-500" /> Optional Credentials</li>
                        <li className="flex items-center gap-3"><LuCircleCheck className="h-4 w-4 text-blue-500" /> Automated Mapping enabled</li>
                        <li className="flex items-center gap-3"><LuCircleCheck className="h-4 w-4 text-blue-500" /> Default Pass: Student@123</li>
                        <li className="flex items-center gap-3"><LuCircleCheck className="h-4 w-4 text-blue-500" /> Batch synchronization</li>
                    </ul>
                </div>

                <button
                    onClick={handleBulkEnroll}
                    disabled={isSubmitting}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-8 rounded-[2.5rem] font-black uppercase tracking-[0.5em] text-[10px] transition-all shadow-2xl shadow-blue-100 disabled:opacity-20 flex items-center justify-center gap-6 group hover:-translate-y-1 active:scale-95"
                >
                    {isSubmitting ? (
                        <>
                            <LuActivity className="h-5 w-5 animate-spin" /> {progress.current} / {progress.total} Enrolled...
                        </>
                    ) : (
                        <>
                            <LuUpload className="h-5 w-5 text-white group-hover:scale-125 transition-transform" /> Enroll {bulkText.split("\n").filter(l => l.trim() && !l.toLowerCase().startsWith("name,")).length} Students
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
