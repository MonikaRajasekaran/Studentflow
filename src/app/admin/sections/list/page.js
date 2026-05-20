"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { getSections, deleteSection, addSection } from "@/services/section.service";
import { getDepartments } from "@/services/department.service";
import { getCourses } from "@/services/course.service";
import Notiflix from "notiflix";
import { 
    LuPlus, 
    LuLayers, 
    LuGraduationCap, 
    LuActivity,
    LuPencil,
    LuBookOpen,
    LuTrash2,
} from "react-icons/lu";
import Link from "next/link";

export default function SectionsListPage() {
    const { user } = useAuth();
    const [sections, setSections] = useState([]);
    const [courses, setCourses] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [selectedDeptId, setSelectedDeptId] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    async function load() {
        if (!user) return;
        try {
            const [s, c, d] = await Promise.all([
                getSections(user.orgId),
                getCourses(user.orgId),
                getDepartments(user.orgId)
            ]);
            setSections(s);
            setCourses(c);
            setDepartments(d);
        } catch (error) {
            Notiflix.Notify.failure("Failed to sync sections directory");
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => { load(); }, [user]);

    async function handleDelete(id) {
        Notiflix.Confirm.show(
            'Confirm Removal',
            'Remove this section? This will affect class mapping for associated students.',
            'Delete',
            'Cancel',
            async () => {
                try {
                    await deleteSection(id);
                    Notiflix.Notify.success("Section Removed");
                    load();
                } catch (e) {
                    Notiflix.Notify.failure("Error: " + e.message);
                }
            }
        );
    }

    async function handleQuickAdd(course) {
        const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const existingNames = sections.filter(s => s.courseId === course.id).map(s => s.name);
        
        let nextName = "";
        for (let i = 0; i < alphabet.length; i++) {
            if (!existingNames.includes(alphabet[i])) {
                nextName = alphabet[i];
                break;
            }
        }

        if (!nextName) return Notiflix.Notify.warning("Maximum section limit reached for this program");

        try {
            await addSection({
                name: nextName,
                courseId: course.id,
                departmentId: course.departmentId,
                orgId: user.orgId
            });
            Notiflix.Notify.success(`Section ${nextName} Added to ${course.name}`);
            load();
        } catch (e) {
            Notiflix.Notify.failure("Quick Add Failed");
        }
    }

    const filteredCourses = courses.filter(c => !selectedDeptId || c.departmentId === selectedDeptId);

    const groupedSections = filteredCourses.map(course => {
        const courseSections = sections.filter(s => s.courseId === course.id);
        const dept = departments.find(d => d.id === course.departmentId);
        return { ...course, deptName: dept?.name || "General", sections: courseSections };
    }).filter(c => c.sections.length > 0);

    if (isLoading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Organizing sections...</p>
        </div>
    );

    return (
        <div className="max-w-6xl mx-auto space-y-12 py-12 px-4">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <div className="flex items-center gap-4 mb-2">
                        <LuLayers className="h-10 w-10 text-indigo-600" />
                        <h1 className="text-6xl font-black text-slate-900 tracking-tight">Academic Sections</h1>
                    </div>
                    <div className="flex flex-col md:flex-row items-start md:items-center gap-6 ml-14">
                        <p className="text-slate-500 font-medium italic">Manage cohort divisions by program</p>
                        <select 
                            value={selectedDeptId} 
                            onChange={e => setSelectedDeptId(e.target.value)}
                            className="bg-slate-100 border-none rounded-xl px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-600 focus:ring-2 focus:ring-indigo-500/20 outline-none cursor-pointer"
                        >
                            <option value="">All Departments</option>
                            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                    </div>
                </div>
                <Link href="/admin/sections" className="bg-slate-900 text-white px-10 py-5 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] shadow-2xl shadow-slate-200 flex items-center gap-3 hover:bg-black transition-all active:scale-95 group">
                    <LuPlus className="h-4 w-4 text-indigo-400 group-hover:rotate-90 transition-transform" /> Create New Section
                </Link>
            </header>

            <div className="grid grid-cols-1 gap-12 animate-in fade-in slide-in-from-bottom-8 duration-1000">
                {groupedSections.length === 0 && (
                    <div className="py-40 text-center bg-slate-50/30 rounded-[3rem] border border-dashed border-slate-200">
                        <LuLayers className="h-20 w-20 mx-auto opacity-10 mb-4" />
                        <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">No Sections Defined Yet</p>
                    </div>
                )}
                
                {groupedSections.map(course => (
                    <div key={course.id} className="space-y-6">
                        <div className="flex items-center gap-4 px-6">
                            <div className="h-10 w-10 bg-slate-100 rounded-xl flex items-center justify-center text-indigo-600">
                                <LuBookOpen className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="text-xl font-black text-slate-900 tracking-tight">{course.name}</h3>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{course.deptName} • {course.durationYears} Year Program</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {course.sections.map(sec => (
                                <div key={sec.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-100/50 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all duration-500 group relative overflow-hidden">
                                    <div className="flex justify-between items-center mb-4">
                                        <div className="h-10 w-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 font-black text-lg">
                                            {sec.name}
                                        </div>
                                        <div className="flex gap-2">
                                            <Link 
                                                href={`/admin/sections/${sec.id}`}
                                                className="h-8 w-8 bg-slate-50 rounded-lg flex items-center justify-center text-slate-400 hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                                            >
                                                <LuPencil className="h-4 w-4" />
                                            </Link>
                                            <button 
                                                onClick={() => handleDelete(sec.id)}
                                                className="h-8 w-8 bg-slate-50 rounded-lg flex items-center justify-center text-slate-400 hover:bg-rose-600 hover:text-white transition-all shadow-sm"
                                            >
                                                <LuTrash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Section Identifier</p>
                                    <h4 className="text-sm font-black text-slate-800 tracking-tight">Section {sec.name}</h4>
                                </div>
                            ))}
                            
                            <button 
                                onClick={() => handleQuickAdd(course)}
                                className="bg-slate-50 border border-dashed border-slate-200 p-6 rounded-[2.5rem] flex flex-col items-center justify-center gap-3 text-slate-400 hover:bg-white hover:border-indigo-200 hover:text-indigo-600 transition-all group"
                            >
                                <LuPlus className="h-6 w-6 group-hover:scale-125 transition-transform" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Quick Add</span>
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
