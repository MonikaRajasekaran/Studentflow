"use client";

import { useState, useEffect } from "react";
import { getDepartments, deleteDepartment } from "@/services/department.service";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuPencil,
    LuTrash2,
    LuSearch,
    LuPlus,
    LuUser,
    LuLayers,
    LuActivity
} from "react-icons/lu";

export default function DepartmentsListPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [depts, setDepts] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    async function load() {
        if (!user) return;
        setDepts(await getDepartments(user.orgId));
    }

    useEffect(() => {
        if (user) load();
    }, [user]);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    async function handleDelete(id) {
        Notiflix.Confirm.show(
            'Confirm Removal',
            'Are you sure you want to remove this department? All linked academic data will be affected.',
            'Remove Division',
            'Cancel',
            async () => {
                setIsDeleting(true);
                try {
                    await deleteDepartment(id);
                    Notiflix.Notify.success("Department successfully removed");
                    await load();
                } catch (error) {
                    Notiflix.Notify.failure("System Error: " + error.message);
                } finally {
                    setIsDeleting(false);
                }
            }
        );
    }

    const filteredDepts = depts.filter(d =>
        d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (d.hod && d.hod.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (loading) return (
        <div className="p-20 text-center flex flex-col items-center gap-4">
            <div className="h-10 w-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-500 font-bold animate-pulse uppercase tracking-[0.2em] text-xs">Loading Department details...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="mx-auto space-y-10 py-4 px-4">
            {/* Minimal Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <h1 className="text-5xl font-black text-slate-900 mb-2 tracking-tight">Departments</h1>
                    <p className="text-slate-500 font-medium italic">Academic Departments and HODs</p>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative group min-w-[300px]">
                        <LuSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-lg opacity-30 group-focus-within:opacity-100 transition-opacity" />
                        <input
                            type="text"
                            placeholder="Filter by name or HOD..."
                            className="w-full pl-14 pr-8 py-4 bg-white border border-slate-100 rounded-2xl text-sm font-medium focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all shadow-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <Link href="/admin/departments" className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] hover:bg-black hover:shadow-2xl hover:shadow-slate-200 transition-all active:scale-95 flex items-center gap-3">
                        <LuPlus className="h-4 w-4" />
                        Add Department
                    </Link>
                </div>
            </div>

            {/* List Container */}
            <div className="bg-white rounded-[3rem] border border-slate-100/50 shadow-[0_30px_70px_rgba(0,0,0,0.03)] overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-1000">
                {/* Table Header Row */}
                <div className="grid grid-cols-12 gap-4 px-12 py-8 bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">
                    <div className="col-span-5 lg:col-span-6 flex items-center gap-2">
                        <LuLayers className="h-3 w-3" /> Department Name
                    </div>
                    <div className="col-span-4 lg:col-span-4 flex items-center gap-2">
                        <LuUser className="h-3 w-3" /> Head of Department
                    </div>
                    <div className="col-span-3 lg:col-span-2 text-right">Actions</div>
                </div>

                {/* Body */}
                <div className="divide-y divide-slate-50">
                    {filteredDepts.length === 0 && (
                        <div className="text-center py-40 bg-slate-50/20 flex flex-col items-center gap-6">
                            <LuLayers className="h-16 w-16 opacity-10" />
                            <h3 className="text-lg font-bold text-slate-400 tracking-tight">No institutional departments found</h3>
                        </div>
                    )}

                    {filteredDepts.map((d, index) => (
                        <div
                            key={d.id}
                            className="grid grid-cols-12 gap-4 px-6 py-4 items-center hover:bg-indigo-50/20 transition-all duration-300 group"
                        >
                            {/* Dept Info */}
                            <div className="col-span-5 lg:col-span-6 flex items-center gap-6">
                                <div className="h-14 w-14 bg-white border border-slate-100 rounded-[1.25rem] flex items-center justify-center text-indigo-600 font-black text-xl shadow-sm group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-all duration-500">
                                    {d.name.substring(0, 1)}
                                </div>
                                <div>
                                    <div className="font-black text-slate-900 text-lg group-hover:text-indigo-600 transition-colors leading-tight mb-1">{d.name}</div>
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                                        <LuActivity className="h-2.5 w-2.5 text-indigo-300" /> ID: {d.id?.substring(0, 8)}
                                    </div>
                                </div>
                            </div>

                            {/* HOD Info */}
                            <div className="col-span-4 lg:col-span-4 flex items-center gap-4">
                                <div className="h-10 w-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-white group-hover:text-indigo-600 transition-all shadow-sm">
                                    <LuUser className="h-5 w-5" />
                                </div>
                                <div>
                                    <div className="text-base font-black text-slate-800 tracking-tight">{d.hod || "Not Assigned"}</div>
                                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Department Head</div>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="col-span-3 lg:col-span-2 flex items-center justify-end gap-3">
                                <Link
                                    href={`/admin/departments/${d.id}`}
                                    className="h-12 w-12 flex items-center justify-center rounded-2xl bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-100 transition-all"
                                    title="Edit Department"
                                >
                                    <LuPencil className="h-5 w-5" />
                                </Link>
                                <button
                                    onClick={() => handleDelete(d.id)}
                                    disabled={isDeleting}
                                    className="h-12 w-12 flex items-center justify-center rounded-2xl bg-white border border-slate-100 text-slate-400 hover:text-rose-600 hover:border-rose-100 hover:shadow-xl hover:shadow-rose-100 transition-all disabled:opacity-50"
                                    title="Delete Department"
                                >
                                    <LuTrash2 className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* List Footer */}
                <div className="px-12 py-8 bg-slate-50/30 border-t border-slate-50 flex justify-between items-center">
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                        System Registry: {filteredDepts.length} Academic Divisions Active
                    </div>
                    <div className="flex items-center gap-3">
                        <LuActivity className="text-indigo-600 text-xs animate-pulse" />
                        <div className="flex gap-1.5">
                            <div className="h-1.5 w-8 bg-indigo-600 rounded-full"></div>
                            <div className="h-1.5 w-1.5 bg-slate-200 rounded-full"></div>
                            <div className="h-1.5 w-1.5 bg-slate-200 rounded-full"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
