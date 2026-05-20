"use client";

import { useState, useEffect } from "react";
import { getSubjects } from "@/services/subject.service";
import { getFaculty } from "@/services/faculty.service";
import { getMappings, deleteMapping } from "@/services/mapping.service";
import { getClasses } from "@/services/class.service";
import { getBatches } from "@/services/batch.service";
import { getDepartments } from "@/services/department.service";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuLink,
    LuPlus,
    LuUser,
    LuBook,
    LuLayers,
    LuPencil,
    LuTrash2,
    LuActivity,
    LuGraduationCap,
    LuShieldAlert
} from "react-icons/lu";

export default function MappingListPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [subjects, setSubjects] = useState([]);
    const [faculty, setFaculty] = useState([]);
    const [mappings, setMappings] = useState([]);
    const [classes, setClasses] = useState([]);
    const [batches, setBatches] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [isDeleting, setIsDeleting] = useState(false);

    async function load() {
        if (!user) return;
        const [sub, fac, map, cls, batchList, deptList] = await Promise.all([
            getSubjects(user.orgId),
            getFaculty(user.orgId),
            getMappings(user.orgId),
            getClasses(user.orgId),
            getBatches(user.orgId),
            getDepartments(user.orgId)
        ]);
        setSubjects(sub);
        setFaculty(fac);
        setMappings(map);
        setClasses(cls);
        setBatches(batchList);
        setDepartments(deptList);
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
            'Confirm Disconnection',
            'Are you sure you want to remove this faculty assignment? This will affect the current academic blueprint and faculty schedules.',
            'Remove Assignment',
            'Cancel',
            async () => {
                setIsDeleting(true);
                try {
                    await deleteMapping(id);
                    Notiflix.Notify.success("Assignment successfully decoupled");
                    await load();
                } catch (error) {
                    Notiflix.Notify.failure("System Error: " + error.message);
                } finally {
                    setIsDeleting(false);
                }
            }
        );
    }

    if (loading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Finding teacher assignments...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="max-w-7xl mx-auto space-y-8 py-6 px-4 pb-20">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <div className="flex items-center gap-3 mb-1">
                        <LuLink className="h-8 w-8 text-indigo-600" />
                        <h1 className="text-4xl font-black text-slate-900 tracking-tight">Assignments</h1>
                    </div>
                    <p className="text-slate-500 font-bold italic ml-11 text-sm">Manage and monitor institutional teaching allocations and curriculum mappings</p>
                </div>
                <Link href="/admin/mapping" className="bg-slate-900 text-white px-8 py-4 rounded-2xl text-[9px] font-black uppercase tracking-[0.2em] hover:bg-black hover:-translate-y-1 transition-all shadow-xl shadow-slate-200 flex items-center gap-3 active:scale-95">
                    <LuPlus className="h-4 w-4" /> New Assignment
                </Link>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
                {mappings.length === 0 && (
                    <div className="col-span-full text-center py-40 bg-slate-50/50 rounded-[4rem] border-2 border-dashed border-slate-200">
                        <LuShieldAlert className="h-20 w-20 mx-auto opacity-10 mb-6" />
                        <p className="font-black uppercase tracking-[0.3em] text-[10px] text-slate-400">Registry Empty</p>
                    </div>
                )}
                {mappings.map((m, idx) => {
                    const sub = subjects.find(s => s.id === m.subjectId);
                    const fac = faculty.find(f => f.id === m.facultyId);
                    const cls = classes.find(c => c.id === m.classId);

                    return (
                        <div
                            key={m.id}
                            className="bg-white p-6 rounded-3xl border border-slate-100/50 shadow-[0_30px_70px_rgba(0,0,0,0.03)] hover:shadow-[0_40px_100px_rgba(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-500 group relative overflow-hidden"
                            style={{ animationDelay: `${idx * 100}ms` }}
                        >
                            <div className="flex justify-between items-start mb-6">
                                <div className="flex gap-4">
                                    <div className="h-12 w-12 bg-gradient-to-br from-indigo-500 to-indigo-600 text-white rounded-2xl flex items-center justify-center font-black text-xl shadow-lg shadow-indigo-100 group-hover:scale-110 transition-transform duration-500">
                                        {fac?.name ? fac.name[0] : "?"}
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-black text-slate-900 leading-tight group-hover:text-indigo-600 transition-colors">
                                            {fac?.name || "Unassigned Faculty"}
                                        </h3>
                                        <div className="flex items-center gap-2 mt-1">
                                            <LuBook className="h-3 w-3 text-indigo-400" />
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">
                                                {sub?.subjectName || "Unknown Subject"}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span className="block text-[8px] font-black text-slate-300 uppercase tracking-[0.2em] mb-1">Academic Term</span>
                                    <span className="inline-flex items-center gap-2 text-[9px] font-black text-indigo-600 bg-indigo-50/50 border border-indigo-100 px-3 py-1 rounded-lg uppercase tracking-widest">
                                        <LuGraduationCap className="h-3 w-3" /> Sem {m.semester || "N/A"}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                                <div className="flex flex-col gap-0.5">
                                    <div className="flex items-center gap-2 text-[8px] font-black text-slate-400 uppercase tracking-[0.2em]">
                                        <LuLayers className="h-2.5 w-2.5 text-indigo-300" /> Assigned Target
                                    </div>
                                    <span className="text-xs font-black text-slate-800 tracking-tight">
                                        {(() => {
                                            if (!cls) return "All Institutional Sections";
                                            let deptId = cls.departmentId;
                                            if (!deptId) {
                                                const parentBatch = batches.find(b => b.id === cls.batchId);
                                                deptId = parentBatch?.departmentId;
                                            }
                                            const dept = departments.find(d => d.id === deptId);
                                            return `${dept ? `${dept.name} - ` : ""}${cls.name}`;
                                        })()}
                                    </span>
                                </div>
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 transition-all duration-500">
                                    <Link
                                        href={`/admin/mapping/${m.id}`}
                                        className="h-10 w-10 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 hover:shadow-lg hover:shadow-indigo-100 transition-all"
                                        title="Edit Assignment"
                                    >
                                        <LuPencil className="h-4 w-4" />
                                    </Link>
                                    <button
                                        onClick={() => handleDelete(m.id)}
                                        disabled={isDeleting}
                                        className="h-10 w-10 flex items-center justify-center rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-rose-600 hover:border-rose-100 hover:shadow-lg hover:shadow-rose-100 transition-all disabled:opacity-50"
                                        title="Remove Assignment"
                                    >
                                        <LuTrash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}