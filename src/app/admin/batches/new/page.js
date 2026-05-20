"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { createBatch } from "@/services/batch.service";
import { getDepartments } from "@/services/department.service";
import { getCourses } from "@/services/course.service";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { notifySuccess, notifyError, notifyWarning } from "@/utils/notifications";

export default function NewBatchPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [depts, setDepts] = useState([]);
    const [courses, setCourses] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const [form, setForm] = useState({
        departmentId: "",
        courseId: "",
        startYear: new Date().getFullYear(),
        durationYears: 3,
        courseName: "",
        sectionCount: 1
    });

    useEffect(() => {
        if (!loading && !user) router.push("/");
    }, [user, loading, router]);

    useEffect(() => {
        async function loadData() {
            if (user) {
                const [d, c] = await Promise.all([
                    getDepartments(user.orgId),
                    getCourses(user.orgId)
                ]);
                setDepts(d);
                setCourses(c);
            }
        }
        loadData();
    }, [user]);

    async function handleSubmit() {
        if (!form.courseId || !form.departmentId) {
            notifyWarning("Fill required fields");
            return;
        }
        setIsSubmitting(true);
        try {
            const selectedCourse = courses.find(c => c.id === form.courseId);
            await createBatch(user.orgId, {
                ...form,
                courseName: selectedCourse.name,
                sectionCount: parseInt(form.sectionCount),
                endYear: parseInt(form.startYear) + parseInt(form.durationYears)
            });
            notifySuccess("New student batch registered!");
            setTimeout(() => router.push("/admin/batches"), 1000);
        } catch (error) {
            notifyError(error.message || "Failed to create batch");
        } finally {
            setIsSubmitting(false);
        }
    }

    if (loading) return <div>Getting things ready...</div>;

    return (
        <div className="container max-w-xl">
            <header className="mb-10 text-center">
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">New Intake</h1>
                <p className="text-slate-500 font-medium">Initialize a student batch and define section capacity</p>
            </header>

            <div className="card space-y-6 shadow-2xl shadow-slate-200 border-none">
                <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Department</label>
                    <select 
                        className="bg-slate-50 border-slate-100"
                        value={form.departmentId} 
                        onChange={(e) => setForm({...form, departmentId: e.target.value})}
                    >
                        <option value="">Select Academic Unit</option>
                        {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                </div>

                <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Degree Program</label>
                    <select 
                        className="bg-slate-50 border-slate-100"
                        value={form.courseId} 
                        onChange={(e) => setForm({...form, courseId: e.target.value})} 
                        disabled={!form.departmentId}
                    >
                        <option value="">Select Course</option>
                        {courses.filter(c => c.departmentId === form.departmentId).map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                </div>

                <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Start Year</label>
                        <input 
                            type="number" 
                            className="bg-slate-50 border-slate-100 text-center"
                            value={form.startYear} 
                            onChange={(e) => setForm({...form, startYear: e.target.value})} 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Duration</label>
                        <select 
                            className="bg-slate-50 border-slate-100"
                            value={form.durationYears} 
                            onChange={(e) => setForm({...form, durationYears: e.target.value})}
                        >
                            {[1,2,3,4,5].map(y => <option key={y} value={y}>{y} Years</option>)}
                        </select>
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sections</label>
                        <input 
                            type="number" 
                            min="1" 
                            max="5" 
                            className="bg-slate-50 border-slate-100 text-center font-bold text-blue-600"
                            value={form.sectionCount} 
                            onChange={(e) => setForm({...form, sectionCount: e.target.value})} 
                        />
                    </div>
                </div>

                <button 
                    onClick={handleSubmit} 
                    disabled={isSubmitting}
                    className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black uppercase tracking-[0.2em] shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all disabled:opacity-50"
                >
                    {isSubmitting ? "Setting up new batch..." : "Create Batch & Initialize Sections"}
                </button>
            </div>
        </div>
    );
}
