"use client";

import { useState, useEffect, useMemo } from "react";
import { getSubjects, deleteSubject } from "@/services/subject.service";
import { getCourses } from "@/services/course.service";
import { getDepartments } from "@/services/department.service";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuBook,
    LuPencil,
    LuTrash2,
    LuPlus,
    LuSearch,
    LuLayers,
    LuGraduationCap,
    LuActivity,
    LuBookOpen,
    LuLayoutGrid
} from "react-icons/lu";

export default function SubjectsListPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [subjects, setSubjects] = useState([]);
    const [courses, setCourses] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [isDeleting, setIsDeleting] = useState(false);

    // Filters State
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedDept, setSelectedDept] = useState("");
    const [selectedSem, setSelectedSem] = useState("");

    async function load() {
        if (!user) return;
        const [subData, courseData, deptData] = await Promise.all([
            getSubjects(user.orgId),
            getCourses(user.orgId),
            getDepartments(user.orgId)
        ]);
        setSubjects(subData);
        setCourses(courseData);
        setDepartments(deptData);
    }

    useEffect(() => {
        if (user) load();
    }, [user]);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    const filteredSubjects = useMemo(() => {
        return subjects.filter(s => {
            const course = courses.find(c => c.id === s.courseId);
            const matchesSearch = s.subjectName.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesDept = !selectedDept || course?.departmentId === selectedDept;
            const matchesSem = !selectedSem || s.semester === parseInt(selectedSem);
            return matchesSearch && matchesDept && matchesSem;
        });
    }, [subjects, courses, searchQuery, selectedDept, selectedSem]);

    const groupedSubjectsByCourse = useMemo(() => {
        const groups = {};
        filteredSubjects.forEach(s => {
            const courseId = s.courseId || "unassigned";
            if (!groups[courseId]) {
                groups[courseId] = [];
            }
            groups[courseId].push(s);
        });
        return groups;
    }, [filteredSubjects]);

    async function handleDelete(id) {
        Notiflix.Confirm.show(
            'Delete Subject',
            'Are you sure you want to permanently delete this subject? This may affect academic blueprints and faculty allocations.',
            'Delete',
            'Cancel',
            async () => {
                setIsDeleting(true);
                try {
                    await deleteSubject(user.orgId, id);
                    Notiflix.Notify.success("Subject deleted successfully");
                    await load();
                } catch (error) {
                    Notiflix.Notify.failure("Error: " + error.message);
                } finally {
                    setIsDeleting(false);
                }
            }
        );
    }

    if (loading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-bold text-slate-500 tracking-wide text-xs animate-pulse">Loading subjects...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-7xl mx-auto px-4 py-4">
            <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-1">Subject List</h1>
                    <p className="text-slate-500 font-bold italic text-[11px] ml-1 opacity-70">View and manage all active subjects by department and semester</p>
                </div>
                <div className="flex items-center gap-3">
                    <Link href="/admin/subjects" className="bg-slate-900 text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-black hover:-translate-y-0.5 transition-all shadow-xl shadow-slate-200 flex items-center gap-3 active:scale-95">
                        <LuPlus className="h-4 w-4 text-indigo-400" /> Add Subject
                    </Link>
                </div>
            </header>

            {/* Premium Interactive Tabs for Departments */}
            <div className="mb-8">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-3 block ml-2 flex items-center gap-2">
                    <LuLayoutGrid className="h-3.5 w-3.5 text-indigo-500" /> Departments
                </label>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none flex-wrap">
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

            {/* Dynamic Dashboard Section */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-10">
                {/* Search Panel */}
                <div className="lg:col-span-4 bg-white p-6 rounded-[2rem] border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.02)] flex flex-col justify-center">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2 block ml-2 flex items-center gap-2">
                        <LuSearch className="h-3 w-3 text-indigo-500" /> Search Subjects
                    </label>
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Enter subject name..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-slate-50 border-none rounded-xl px-5 py-3.5 text-sm font-bold text-slate-800 placeholder:text-slate-400 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none"
                        />
                    </div>
                </div>

                {/* Semester Timeline Tabs */}
                <div className="lg:col-span-8 bg-white p-6 rounded-[2rem] border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.02)]">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2 block ml-2 flex items-center gap-2">
                        <LuGraduationCap className="h-3.5 w-3.5 text-indigo-500" /> Semesters
                    </label>
                    <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none flex-wrap">
                        <button
                            onClick={() => setSelectedSem("")}
                            className={`px-4 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap active:scale-95 ${!selectedSem ? "bg-slate-900 text-white shadow-lg shadow-slate-200" : "bg-slate-50 text-slate-500 hover:bg-slate-100"}`}
                        >
                            All Semesters
                        </button>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                            <button
                                key={sem}
                                onClick={() => setSelectedSem(sem.toString())}
                                className={`px-4 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap active:scale-95 ${selectedSem === sem.toString() ? "bg-slate-900 text-white shadow-lg shadow-slate-200" : "bg-slate-50 text-slate-500 hover:bg-slate-100"}`}
                            >
                                Sem {sem}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Table View Groups */}
            {Object.keys(groupedSubjectsByCourse).length === 0 ? (
                <div className="bg-white rounded-[3rem] p-24 text-center border border-slate-100 shadow-[0_30px_80px_rgba(0,0,0,0.02)] flex flex-col items-center gap-6">
                    <div className="h-20 w-20 bg-indigo-50 rounded-[2rem] flex items-center justify-center text-indigo-600 animate-pulse">
                        <LuBookOpen className="h-10 w-10" />
                    </div>
                    <div>
                        <h3 className="font-black uppercase tracking-widest text-slate-900 text-sm mb-1.5">No Subjects Found</h3>
                        <p className="text-slate-400 text-xs font-medium max-w-sm mx-auto leading-relaxed">
                            No subjects matched your selected filters. Try changing your department, semester, or search query.
                        </p>
                    </div>
                </div>
            ) : (
                <div className="space-y-12">
                    {Object.entries(groupedSubjectsByCourse).map(([courseId, courseSubjects]) => {
                        const course = courses.find(c => c.id === courseId);
                        const dept = departments.find(d => d.id === course?.departmentId);
                        return (
                            <div key={courseId} className="bg-white rounded-[3rem] shadow-[0_40px_100px_rgba(0,0,0,0.02)] border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-700">
                                {/* Course Header Section */}
                                <div className="bg-slate-50/70 border-b border-slate-100 px-8 py-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <div>
                                        <div className="flex items-center gap-3">
                                            <div className="h-2.5 w-2.5 rounded-full bg-indigo-600"></div>
                                            <h3 className="text-lg font-black text-slate-955 tracking-tight">{course?.name || "Unassigned Program"}</h3>
                                        </div>
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1 flex items-center gap-2">
                                            <LuLayers className="h-3 w-3 text-indigo-400" /> {dept?.name || "General"}
                                        </p>
                                    </div>
                                    <div className="bg-indigo-50 text-indigo-600 text-[9px] font-black px-4 py-2 rounded-xl uppercase tracking-widest border border-indigo-100/50 shadow-sm">
                                        {courseSubjects.length} Subjects
                                    </div>
                                </div>

                                {/* Table View */}
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-white border-b border-slate-50">
                                                <th className="px-8 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100">
                                                    <div className="flex items-center gap-2.5">
                                                        <LuBook className="h-3.5 w-3.5 text-slate-400" /> Subject Name
                                                    </div>
                                                </th>
                                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-center font-bold">Semester</th>
                                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-center font-bold">Type</th>
                                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-center font-bold">Classes per Week</th>
                                                <th className="px-8 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 text-right pr-12">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {courseSubjects.map((s) => (
                                                <tr key={s.id} className="hover:bg-indigo-50/5 transition-all duration-300 group">
                                                    <td className="px-8 py-4.5">
                                                        <h4 className="font-black text-slate-900 text-base leading-tight group-hover:text-indigo-600 transition-colors">{s.subjectName}</h4>
                                                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1 flex items-center gap-2">
                                                            <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div> Active
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4.5 text-center">
                                                        <span className="inline-flex items-center gap-1.5 bg-indigo-50/50 text-indigo-600 text-[9px] font-black px-3 py-1.5 rounded-lg uppercase tracking-widest border border-indigo-100/30">
                                                            <LuGraduationCap className="h-3 w-3" /> Sem {s.semester}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4.5 text-center">
                                                        <span className={`inline-block px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider ${s.subjectType === 'lab' ? 'bg-amber-50 text-amber-600 border border-amber-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                                                            {s.subjectType || 'theory'}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4.5 text-center font-bold">
                                                        <div className="flex flex-col items-center">
                                                            <span className="text-base font-black text-slate-800 tracking-tighter">{s.weeklyPeriods}</span>
                                                            <span className="text-[7px] font-black text-slate-300 uppercase tracking-widest">Classes</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-4.5 text-right pr-12">
                                                        <div className="flex justify-end items-center gap-2.5 opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 transition-all duration-500">
                                                            <Link
                                                                href={`/admin/subjects/${s.id}`}
                                                                className="h-9 w-9 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 hover:shadow-lg hover:shadow-indigo-100/50 transition-all"
                                                                title="Edit Subject"
                                                            >
                                                                <LuPencil className="h-3.5 w-3.5" />
                                                            </Link>
                                                            <button
                                                                onClick={() => handleDelete(s.id)}
                                                                disabled={isDeleting}
                                                                className="h-9 w-9 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-100 hover:shadow-lg hover:shadow-rose-100/50 transition-all disabled:opacity-50"
                                                                title="Delete Subject"
                                                            >
                                                                <LuTrash2 className="h-3.5 w-3.5" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
