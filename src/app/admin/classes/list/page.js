"use client";

import { useState, useEffect, useMemo } from "react";
import { getClasses, deleteClass } from "@/services/class.service";
import { getDepartments } from "@/services/department.service";
import { getBatches } from "@/services/batch.service";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notiflix from "notiflix";
import { 
    LuTrash2, 
    LuSearch, 
    LuPlus, 
    LuBookOpen, 
    LuActivity, 
    LuLayers,
    LuGraduationCap,
    LuPencil,
    LuLayoutGrid
} from "react-icons/lu";

export default function ClassesListPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [classes, setClasses] = useState([]);
    const [depts, setDepts] = useState([]);
    const [batches, setBatches] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedDept, setSelectedDept] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    async function load() {
        if (!user) return;
        const [clsData, deptsData, batchesData] = await Promise.all([
            getClasses(user.orgId),
            getDepartments(user.orgId),
            getBatches(user.orgId)
        ]);
        setClasses(clsData);
        setDepts(deptsData);
        setBatches(batchesData);
    }

    useEffect(() => {
        if (user) load();
    }, [user]);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    async function handleDelete(classId) {
        Notiflix.Confirm.show(
            'Confirm Removal',
            'Are you sure you want to permanently delete this class? This will affect attendance records and schedules.',
            'Yes, Delete',
            'Cancel',
            async () => {
                setIsDeleting(true);
                try {
                    await deleteClass(user.orgId, classId);
                    Notiflix.Notify.success("Class deleted successfully");
                    await load();
                } catch (error) {
                    Notiflix.Notify.failure("Error: " + error.message);
                } finally {
                    setIsDeleting(false);
                }
            }
        );
    }

    const filteredClasses = useMemo(() => {
        return classes.filter(c => {
            const batch = batches.find(b => b.id === c.batchId);
            const deptId = c.departmentId || batch?.departmentId;
            const deptName = depts.find(d => d.id === deptId)?.name || "";
            
            const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
               c.section.toLowerCase().includes(searchTerm.toLowerCase()) ||
               deptName.toLowerCase().includes(searchTerm.toLowerCase());
               
            const matchesDept = !selectedDept || deptId === selectedDept;
            return matchesSearch && matchesDept;
        });
    }, [classes, batches, depts, searchTerm, selectedDept]);

    if (loading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-bold text-slate-500 tracking-wide text-xs animate-pulse">Loading classes...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-7xl mx-auto px-4 py-4 space-y-8 animate-in fade-in duration-700">
            {/* Header */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-1">Class List</h1>
                    <p className="text-slate-500 font-bold italic text-[11px] ml-1 opacity-70">View and manage all active classes by department</p>
                </div>
                <Link href="/admin/classes" className="bg-slate-900 text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-slate-200 flex items-center gap-3 hover:bg-black transition-all active:scale-95 group shrink-0">
                    <LuPlus className="h-4 w-4 text-indigo-400 group-hover:rotate-90 transition-transform" /> Add Class
                </Link>
            </header>

            {/* Filter Section: Departments (Left) + Search (Right) */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 w-full">
                {/* Premium Interactive Tabs for Departments */}
                <div className="flex-1 w-full">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-3 block ml-2 flex items-center gap-2">
                        <LuLayoutGrid className="h-3.5 w-3.5 text-indigo-500" /> Departments
                    </label>
                    <div className="flex gap-2 flex-wrap">
                        <button
                            onClick={() => setSelectedDept("")}
                            className={`px-6 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-[0.15em] transition-all whitespace-nowrap active:scale-95 ${!selectedDept ? "bg-indigo-600 text-white shadow-xl shadow-indigo-100" : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"}`}
                        >
                            All Departments
                        </button>
                        {depts.map(d => (
                            <button
                                key={d.id}
                                onClick={() => setSelectedDept(d.id)}
                                className={`px-6 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-[0.15em] transition-all whitespace-nowrap active:scale-95 ${selectedDept === d.id ? "bg-indigo-600 text-white shadow-xl shadow-indigo-100" : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"}`}
                            >
                                {d.name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Reduced-width Search Bar placed on the right */}
                <div className="w-full lg:w-72 shrink-0 bg-white p-4.5 rounded-[2rem] border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.02)]">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2 block ml-2 flex items-center gap-2">
                        <LuSearch className="h-3 w-3 text-indigo-500" /> Search Classes
                    </label>
                    <div className="relative">
                        <input 
                            type="text" 
                            placeholder="Search classes..." 
                            className="w-full bg-slate-50 border-none rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* List Container */}
            <div className="bg-white rounded-[3rem] shadow-[0_40px_100px_rgba(0,0,0,0.02)] border border-slate-100 overflow-hidden">
                {/* Table Header Row */}
                <div className="px-8 py-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="h-2.5 w-2.5 rounded-full bg-indigo-600"></div>
                        <h2 className="text-lg font-black text-slate-900 tracking-tight">Classes</h2>
                    </div>
                    <div className="bg-indigo-50 text-indigo-600 text-[9px] font-black px-4 py-2 rounded-xl uppercase tracking-widest border border-indigo-100/50 shadow-sm">
                        {filteredClasses.length} Classes
                    </div>
                </div>

                {/* Body Table format */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-white border-b border-slate-50">
                                <th className="px-8 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100">Class Name</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100">Department</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-center font-bold">Semester</th>
                                <th className="px-8 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-right pr-12">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filteredClasses.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-8 py-24 text-center">
                                        <div className="h-20 w-20 bg-indigo-50 rounded-[2rem] flex items-center justify-center text-indigo-600 animate-pulse mx-auto mb-6">
                                            <LuGraduationCap className="h-10 w-10" />
                                        </div>
                                        <div>
                                            <h3 className="font-black uppercase tracking-widest text-slate-900 text-sm mb-1.5">No Classes Found</h3>
                                            <p className="text-slate-400 text-xs font-medium max-w-sm mx-auto leading-relaxed">
                                                No classes matched your selected filters. Try changing your department or search query.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredClasses.map((c) => {
                                    const batch = batches.find(b => b.id === c.batchId);
                                    const deptId = c.departmentId || batch?.departmentId;
                                    const deptName = depts.find(d => d.id === deptId)?.name || "General Division";
                                    return (
                                        <tr key={c.id} className="hover:bg-indigo-50/5 transition-all duration-300 group">
                                            <td className="px-8 py-5 align-middle">
                                                <div className="flex items-center gap-4">
                                                    <div className="h-12 w-12 bg-white border border-slate-100 rounded-2xl flex items-center justify-center text-indigo-600 font-black text-lg shadow-sm group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 group-hover:rotate-6 transition-all duration-500">
                                                        {c.section}
                                                    </div>
                                                    <div>
                                                        <p className="text-lg font-black text-slate-900 group-hover:text-indigo-600 transition-colors leading-tight">{c.name}</p>
                                                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1 flex items-center gap-2">
                                                            <span className="bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-lg text-slate-400 font-black tracking-wider">Section {c.section}</span>
                                                            <span className="text-indigo-400 font-black tracking-widest">ID: {c.id?.substring(0, 8)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5 align-middle">
                                                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 text-[9px] font-black text-slate-600 uppercase tracking-widest border border-slate-200/60">
                                                    <LuLayers className="h-3 w-3 text-indigo-400" />
                                                    {deptName}
                                                </span>
                                            </td>
                                            <td className="px-6 py-5 align-middle text-center">
                                                <span className="inline-flex items-center gap-1.5 bg-indigo-50/50 text-indigo-600 text-[9px] font-black px-3 py-1.5 rounded-lg uppercase tracking-widest border border-indigo-100/30">
                                                    <LuGraduationCap className="h-3 w-3" /> Semester {c.semester}
                                                </span>
                                            </td>
                                            <td className="px-8 py-5 align-middle text-right pr-12">
                                                <div className="flex justify-end items-center gap-2.5 opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 transition-all duration-500">
                                                    <Link 
                                                        href={`/admin/classes/${c.id}`} 
                                                        className="h-9 w-9 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:border-indigo-100 hover:shadow-lg hover:shadow-indigo-100/50 transition-all"
                                                        title="Edit Class"
                                                    >
                                                        <LuPencil className="h-3.5 w-3.5" />
                                                    </Link>
                                                    <button 
                                                        onClick={() => handleDelete(c.id)}
                                                        disabled={isDeleting}
                                                        className="h-9 w-9 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100 hover:shadow-lg hover:shadow-rose-100/50 transition-all disabled:opacity-50"
                                                        title="Delete Class"
                                                    >
                                                        <LuTrash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* List Footer */}
                <div className="px-12 py-5 bg-slate-50/30 border-t border-slate-50 flex justify-between items-center">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">
                        System Registry: {filteredClasses.length} Registered Classes
                    </div>
                    <div className="flex items-center gap-3">
                        <LuActivity className="text-indigo-600 text-xs animate-pulse" />
                        <div className="flex gap-1.5">
                            <div className="h-1.5 w-8 bg-indigo-600 rounded-full"></div>
                            <div className="h-1.5 w-1.5 bg-slate-200 rounded-full"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
