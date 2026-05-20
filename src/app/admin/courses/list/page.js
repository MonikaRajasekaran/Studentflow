"use client";

import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/providers/authProvider";
import { getCourses, deleteCourse } from "@/services/course.service";
import { getDepartments } from "@/services/department.service";
import Notiflix from "notiflix";
import { 
    LuPlus, 
    LuGraduationCap, 
    LuLayers, 
    LuCalendar, 
    LuBookOpen, 
    LuActivity,
    LuPencil,
    LuTrash2,
    LuSearch,
    LuLayoutGrid
} from "react-icons/lu";
import Link from "next/link";

export default function CoursesListPage() {
    const { user } = useAuth();
    const [courses, setCourses] = useState([]);
    const [depts, setDepts] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedDept, setSelectedDept] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    async function load() {
        if (!user) return;
        try {
            const [c, d] = await Promise.all([
                getCourses(user.orgId),
                getDepartments(user.orgId)
            ]);
            setCourses(c);
            setDepts(d);
        } catch (error) {
            Notiflix.Notify.failure("Failed to sync course directory");
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => { load(); }, [user]);

    async function handleDelete(id) {
        Notiflix.Confirm.show(
            'Delete Course',
            'Are you sure you want to delete this course?',
            'Delete',
            'Cancel',
            async () => {
                try {
                    await deleteCourse(id);
                    Notiflix.Notify.success("Course deleted successfully");
                    load();
                } catch (e) {
                    Notiflix.Notify.failure("Error: " + e.message);
                }
            }
        );
    }

    const filteredCourses = useMemo(() => {
        return courses.filter(c => {
            const dept = depts.find(d => d.id === c.departmentId);
            const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                (dept && dept.name.toLowerCase().includes(searchTerm.toLowerCase()));
            const matchesDept = !selectedDept || c.departmentId === selectedDept;
            return matchesSearch && matchesDept;
        });
    }, [courses, depts, searchTerm, selectedDept]);

    if (isLoading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-bold text-slate-500 tracking-wide text-xs animate-pulse">Loading courses...</p>
        </div>
    );

    return (
        <div className="container max-w-7xl mx-auto px-4 py-4 space-y-8 animate-in fade-in duration-700">
            {/* Header */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-1">Course List</h1>
                    <p className="text-slate-500 font-bold italic text-[11px] ml-1 opacity-70">View and manage all active academic courses by department</p>
                </div>
                <Link href="/admin/courses" className="bg-slate-900 text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-slate-200 flex items-center gap-3 hover:bg-black transition-all active:scale-95 group shrink-0">
                    <LuPlus className="h-4 w-4 text-indigo-400 group-hover:rotate-90 transition-transform" /> Add Course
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
                        <LuSearch className="h-3 w-3 text-indigo-500" /> Search Courses
                    </label>
                    <div className="relative">
                        <input 
                            type="text"
                            placeholder="Search courses..."
                            className="w-full bg-slate-50 border-none rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* Courses Table Container */}
            <div className="bg-white rounded-[3rem] shadow-[0_40px_100px_rgba(0,0,0,0.02)] border border-slate-100 overflow-hidden">
                <div className="px-8 py-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="h-2.5 w-2.5 rounded-full bg-indigo-600"></div>
                        <h2 className="text-lg font-black text-slate-900 tracking-tight">Courses</h2>
                    </div>
                    <div className="bg-indigo-50 text-indigo-600 text-[9px] font-black px-4 py-2 rounded-xl uppercase tracking-widest border border-indigo-100/50 shadow-sm">
                        {filteredCourses.length} Courses
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-white border-b border-slate-50">
                                <th className="px-8 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100">Course Name</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100">Department</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-center font-bold">Duration</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-center font-bold">Semesters</th>
                                <th className="px-8 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-right pr-12">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filteredCourses.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-8 py-24 text-center">
                                        <div className="h-20 w-20 bg-indigo-50 rounded-[2rem] flex items-center justify-center text-indigo-600 animate-pulse mx-auto mb-6">
                                            <LuBookOpen className="h-10 w-10" />
                                        </div>
                                        <div>
                                            <h3 className="font-black uppercase tracking-widest text-slate-900 text-sm mb-1.5">No Courses Found</h3>
                                            <p className="text-slate-400 text-xs font-medium max-w-sm mx-auto leading-relaxed">
                                                No courses matched your selected filters. Try changing your department or search query.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredCourses.map(c => {
                                    const dept = depts.find(d => d.id === c.departmentId);
                                    return (
                                        <tr key={c.id} className="hover:bg-indigo-50/5 transition-all duration-300 group">
                                            <td className="px-8 py-5 align-middle">
                                                <div className="flex items-center gap-4">
                                                    <div className="h-12 w-12 bg-white border border-slate-100 rounded-2xl flex items-center justify-center text-indigo-400 group-hover:bg-indigo-600 group-hover:border-indigo-600 group-hover:text-white transition-all shadow-sm">
                                                        <LuGraduationCap className="h-6 w-6" />
                                                    </div>
                                                    <div>
                                                        <p className="text-lg font-black text-slate-900 group-hover:text-indigo-600 transition-colors leading-tight">{c.name}</p>
                                                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1 flex items-center gap-2">
                                                            <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div> Active
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5 align-middle">
                                                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 text-[9px] font-black text-slate-600 uppercase tracking-widest border border-slate-200/60">
                                                    <LuLayers className="h-3 w-3 text-indigo-400" />
                                                    {dept?.name || "General"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-5 align-middle text-center">
                                                <span className="inline-flex items-center gap-1.5 bg-slate-50 text-slate-700 px-3 py-1.5 rounded-lg text-sm font-bold border border-slate-100">
                                                    <LuCalendar className="h-3.5 w-3.5 text-indigo-400" /> {c.durationYears} Years
                                                </span>
                                            </td>
                                            <td className="px-6 py-5 align-middle text-center font-bold">
                                                <div className="flex flex-col items-center">
                                                    <span className="text-base font-black text-slate-800 tracking-tighter">{c.totalSemesters || c.durationYears * 2}</span>
                                                    <span className="text-[7px] font-black text-slate-300 uppercase tracking-widest">Semesters</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 align-middle text-right pr-12">
                                                <div className="flex justify-end items-center gap-2.5 opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 transition-all duration-500">
                                                    <Link 
                                                        href={`/admin/courses/${c.id}`}
                                                        className="h-9 w-9 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:border-indigo-100 hover:shadow-lg hover:shadow-indigo-100/50 transition-all"
                                                        title="Edit Course"
                                                    >
                                                        <LuPencil className="h-3.5 w-3.5" />
                                                    </Link>
                                                    <button 
                                                        onClick={() => handleDelete(c.id)}
                                                        className="h-9 w-9 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100 hover:shadow-lg hover:shadow-rose-100/50 transition-all"
                                                        title="Delete Course"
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
            </div>
        </div>
    );
}
