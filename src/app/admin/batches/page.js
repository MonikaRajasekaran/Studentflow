"use client";

import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/providers/authProvider";
import { db } from "@/library/firebase";
import { collection, query, where, getDocs, orderBy, limit, startAfter } from "firebase/firestore";
import { deleteBatch } from "@/services/batch.service";
import { getCourses } from "@/services/course.service";
import { getDepartments } from "@/services/department.service";
import { getAcademicSettings } from "@/services/settings.service";
import { calculateAcademicDetails } from "@/utils/academic";
import Link from "next/link";
import Notiflix from "notiflix";
import { 
    LuUsers, 
    LuPlus, 
    LuInfo, 
    LuActivity, 
    LuCalendar,
    LuLayers,
    LuGraduationCap,
    LuSearch,
    LuLayoutGrid,
    LuTrash2
} from "react-icons/lu";

export default function BatchListPage() {
    const { user, loading } = useAuth();
    const [batches, setBatches] = useState([]);
    const [courses, setCourses] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [academicSettings, setAcademicSettings] = useState(null);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedDept, setSelectedDept] = useState("");
    const [searchTerm, setSearchTerm] = useState("");

    const [lastVisible, setLastVisible] = useState(null);
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingData, setIsLoadingData] = useState(true);

    async function load(isLoadMore = false) {
        if (!user) return;
        setIsLoadingData(true);
        try {
            let q = query(
                collection(db, "batches"), 
                where("orgId", "==", user.orgId),
                where("startYear", "==", Number(selectedYear)),
                orderBy("createdAt", "desc"),
                limit(20)
            );

            if (isLoadMore && lastVisible) {
                q = query(q, startAfter(lastVisible));
            }

            const [batchSnap, courseSnap, deptSnap, settings] = await Promise.all([
                getDocs(q),
                getCourses(user.orgId),
                getDepartments(user.orgId),
                getAcademicSettings(user.orgId)
            ]);

            const newBatches = batchSnap.docs.map(d => ({ id: d.id, ...d.data() }));
            setBatches(prev => isLoadMore ? [...prev, ...newBatches] : newBatches);
            setCourses(courseSnap);
            setDepartments(deptSnap);
            setAcademicSettings(settings);
            setLastVisible(batchSnap.docs[batchSnap.docs.length - 1]);
            if (batchSnap.docs.length < 10) setHasMore(false);
        } catch (error) {
            Notiflix.Notify.failure("Failed to sync batch directory");
        } finally {
            setIsLoadingData(false);
        }
    }

    useEffect(() => {
        if (user) load();
    }, [user, selectedYear]);

    async function handleDelete(batchId) {
        Notiflix.Confirm.show(
            'Confirm Removal',
            'Are you sure you want to delete this batch? This will remove the intake record from the registry.',
            'Yes, Delete',
            'Cancel',
            async () => {
                try {
                    await deleteBatch(user.orgId, batchId);
                    Notiflix.Notify.success("Batch deleted successfully");
                    load();
                } catch (error) {
                    Notiflix.Notify.failure("Error: " + error.message);
                }
            }
        );
    }

    const filteredBatches = useMemo(() => {
        return batches.filter(batch => {
            const course = courses.find(c => c.id === batch.courseId);
            const dept = departments.find(d => d.id === course?.departmentId);
            const deptId = course?.departmentId || "";
            const deptName = dept?.name || "";
            const courseName = course?.name || "Unassigned Program";
            
            const matchesSearch = courseName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                deptName.toLowerCase().includes(searchTerm.toLowerCase());
                
            const matchesDept = !selectedDept || deptId === selectedDept;
            return matchesSearch && matchesDept;
        });
    }, [batches, courses, departments, searchTerm, selectedDept]);

    if (loading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-bold text-slate-500 tracking-wide text-xs animate-pulse">Loading batches...</p>
        </div>
    );

    return (
        <div className="container max-w-7xl mx-auto px-4 py-4 space-y-8 animate-in fade-in duration-700">
            {/* Header */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-1">Batch List</h1>
                    <p className="text-slate-500 font-bold italic text-[11px] ml-1 opacity-70">View and manage all active academic batches</p>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
                    <div className="bg-white px-5 py-3 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3 w-full sm:w-auto shrink-0 justify-between sm:justify-start">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Intake Year</span>
                        <input 
                            type="number" 
                            value={selectedYear} 
                            onChange={(e) => setSelectedYear(e.target.value)}
                            className="bg-slate-50 border-none rounded-xl px-4 py-2 text-xs font-black text-slate-900 w-24 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all text-center"
                        />
                    </div>
                    <Link href="/admin/students" className="bg-slate-900 text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-slate-200 flex items-center gap-3 hover:bg-black transition-all active:scale-95 group shrink-0 w-full sm:w-auto justify-center">
                        <LuPlus className="h-4 w-4 text-indigo-400 group-hover:rotate-90 transition-transform" /> Enroll Students
                    </Link>
                </div>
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
                        {departments.map(d => (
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
                        <LuSearch className="h-3 w-3 text-indigo-500" /> Search Batches
                    </label>
                    <div className="relative">
                        <input 
                            type="text" 
                            placeholder="Search batches..." 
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
                        <h2 className="text-lg font-black text-slate-900 tracking-tight">Batches</h2>
                    </div>
                    <div className="bg-indigo-50 text-indigo-600 text-[9px] font-black px-4 py-2 rounded-xl uppercase tracking-widest border border-indigo-100/50 shadow-sm">
                        {filteredBatches.length} Batches
                    </div>
                </div>

                {/* Table Layout */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-white border-b border-slate-50">
                                <th className="px-8 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100">Program / Batch</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100">Department</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-center font-bold">Academic Cycle</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-center font-bold">Intake Period</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-center font-bold">Status</th>
                                <th className="px-8 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-right pr-12">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filteredBatches.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="px-8 py-24 text-center">
                                        <div className="h-20 w-20 bg-indigo-50 rounded-[2rem] flex items-center justify-center text-indigo-600 animate-pulse mx-auto mb-6">
                                            <LuUsers className="h-10 w-10" />
                                        </div>
                                        <div>
                                            <h3 className="font-black uppercase tracking-widest text-slate-900 text-sm mb-1.5">No Batches Found</h3>
                                            <p className="text-slate-400 text-xs font-medium max-w-sm mx-auto leading-relaxed">
                                                No batches matched your selected year, filters or search query.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredBatches.map((batch) => {
                                    const course = courses.find(c => c.id === batch.courseId);
                                    const dept = departments.find(d => d.id === course?.departmentId);
                                    
                                    const { currentYear, currentSemester } = calculateAcademicDetails(
                                        batch.startYear, 
                                        batch.durationYears, 
                                        academicSettings
                                    );
                                    
                                    const progress = (currentYear / batch.durationYears) * 100;
                                    const startVal = Number(batch.startYear);
                                    const yearDigits = startVal ? startVal.toString().substring(2, 4) : "26";

                                    return (
                                        <tr key={batch.id} className="hover:bg-indigo-50/5 transition-all duration-300 group">
                                            <td className="px-8 py-5 align-middle">
                                                <div className="flex items-center gap-4">
                                                    <div className="h-12 w-12 bg-white border border-slate-100 rounded-2xl flex items-center justify-center text-indigo-400 group-hover:bg-indigo-600 group-hover:border-indigo-600 group-hover:text-white transition-all shadow-sm font-black text-sm">
                                                        B{yearDigits}
                                                    </div>
                                                    <div>
                                                        <p className="text-lg font-black text-slate-900 group-hover:text-indigo-600 transition-colors leading-tight">{course?.name || "Unassigned Program"}</p>
                                                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1 flex items-center gap-2">
                                                            <span className="bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-lg text-slate-400 font-black tracking-wider">Start Year {batch.startYear}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5 align-middle">
                                                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 text-[9px] font-black text-slate-600 uppercase tracking-widest border border-slate-200/60">
                                                    <LuLayers className="h-3 w-3 text-indigo-400" />
                                                    {dept?.name || "Global Division"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-5 align-middle">
                                                <div className="flex flex-col gap-1.5 max-w-[140px] mx-auto">
                                                    <div className="flex justify-between items-center text-[9px] font-black text-slate-500 uppercase tracking-wider">
                                                        <span>Yr {currentYear}/{batch.durationYears}</span>
                                                        <span className="text-indigo-600">Sem {currentSemester}</span>
                                                    </div>
                                                    <div className="w-full h-2 bg-slate-50 rounded-full overflow-hidden border border-slate-100/80 p-[1px]">
                                                        <div 
                                                            className="h-full bg-indigo-600 rounded-full transition-all duration-1000" 
                                                            style={{ width: `${progress}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5 align-middle text-center">
                                                <span className="inline-flex items-center gap-1.5 bg-slate-50 text-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-100">
                                                {batch.startYear} — {batch.endYear}
                                                </span>
                                            </td>
                                            <td className="px-6 py-5 align-middle text-center">
                                                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${batch.status === 'active' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100/50' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                                                    <div className={`w-1.5 h-1.5 rounded-full ${batch.status === 'active' ? 'bg-emerald-500' : 'bg-slate-400'}`}></div> {batch.status}
                                                </span>
                                            </td>
                                            <td className="px-8 py-5 align-middle text-right pr-12">
                                                <div className="flex justify-end items-center gap-2.5 opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 transition-all duration-500">
                                                    <Link 
                                                        href={`/admin/batches/${batch.id}`} 
                                                        className="h-9 w-9 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:border-indigo-100 hover:shadow-lg hover:shadow-indigo-100/50 transition-all"
                                                        title="View Logistics"
                                                    >
                                                        <LuInfo className="h-3.5 w-3.5" />
                                                    </Link>
                                                    <button 
                                                        onClick={() => handleDelete(batch.id)}
                                                        className="h-9 w-9 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100 hover:shadow-lg hover:shadow-rose-100/50 transition-all"
                                                        title="Delete Batch"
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
                        System Registry: {filteredBatches.length} Registered Batches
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
