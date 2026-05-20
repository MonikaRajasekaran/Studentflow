"use client";

import { useState, useEffect } from "react";
import { addDepartment } from "@/services/department.service";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuLayers,
    LuCirclePlus,
    LuUser,
    LuChevronLeft,
    LuSave,
    LuActivity
} from "react-icons/lu";

export default function CreateDepartmentPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [name, setName] = useState("");
    const [hod, setHod] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    async function save() {
        if (!name) {
            return Notiflix.Notify.warning("Department designation is required.");
        }
        setIsSubmitting(true);
        try {
            await addDepartment({
                name,
                hod,
                orgId: user.orgId,
                createdAt: new Date()
            });
            setName("");
            setHod("");
            Notiflix.Notify.success("New Institutional Department Created");
            router.push("/admin/departments/list");
        } catch (error) {
            Notiflix.Notify.failure("System Error: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (loading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Setting up departments...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="max-w-4xl mx-auto py-12 px-4 pb-32">
            <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <div className="flex items-center gap-4 mb-2">
                        <LuCirclePlus className="h-10 w-10 text-indigo-600" />
                        <h1 className="text-5xl font-black text-slate-900 tracking-tight">New Department</h1>
                    </div>
                    <p className="text-slate-500 font-medium italic ml-14">Initialize a new academic department within the institutional record</p>
                </div>
                <Link href="/admin/departments/list" className="bg-slate-100 text-slate-600 px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-slate-200 transition-all flex items-center gap-2 active:scale-95 shadow-sm">
                    <LuChevronLeft className="h-3.5 w-3.5" /> Back to List
                </Link>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                <div className="lg:col-span-7 animate-in fade-in slide-in-from-left-8 duration-1000">
                    <div className="bg-white p-10 rounded-[3rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50 space-y-8 relative overflow-hidden group">
                        <LuLayers className="absolute -right-8 -top-8 h-32 w-32 text-indigo-600 opacity-5 group-hover:rotate-12 transition-transform duration-700" />

                        <div className="space-y-3 relative z-10">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                <LuLayers className="h-3 w-3" /> Department Designation
                            </label>
                            <input
                                className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 placeholder:text-slate-300 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                placeholder="e.g. Computer Science & Engineering"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>

                        <div className="space-y-3 relative z-10">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 flex items-center gap-2">
                                <LuUser className="h-3 w-3" /> Head of Department (HOD)
                            </label>
                            <input
                                className="w-full bg-slate-50/50 border-none rounded-2xl px-6 py-5 text-lg font-black text-slate-900 placeholder:text-slate-300 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                                placeholder="e.g. Dr. Robert Fox"
                                value={hod}
                                onChange={(e) => setHod(e.target.value)}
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
                                        <LuSave className="h-4 w-4 text-indigo-400 group-hover:scale-125 transition-transform" /> Register Department
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                <aside className="lg:col-span-5 space-y-8 animate-in fade-in slide-in-from-right-8 duration-1000">
                    <div className="bg-indigo-600 p-10 rounded-[3rem] text-white shadow-2xl shadow-indigo-200 overflow-hidden relative group">
                        <LuActivity className="absolute -right-4 -top-4 h-24 w-24 text-white opacity-10 group-hover:scale-110 transition-transform duration-700" />
                        <h3 className="text-xl font-black mb-4 tracking-tight">System Notice</h3>
                        <p className="text-indigo-100 text-sm font-medium leading-relaxed opacity-80 italic">
                            Registering a new department establishes a top-level administrative container. You can subsequently assign faculty and map academic batches to this department.
                        </p>
                    </div>

                    <div className="bg-slate-50 p-10 rounded-[3rem] border border-slate-100 flex flex-col items-center justify-center text-center">
                        <div className="h-16 w-16 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm mb-6">
                            <LuLayers className="h-8 w-8" />
                        </div>
                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">Institutional Structure</p>
                        <p className="text-slate-500 text-sm mt-3 font-medium">Departments act as primary nodes in the academic lifecycle.</p>
                    </div>
                </aside>
            </div>
        </div>
    );
}
