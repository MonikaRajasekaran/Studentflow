"use client";

import { useState, useEffect, use } from "react";
import { useAuth } from "@/providers/authProvider";
import { getBatchById } from "@/services/batch.service";
import { getClasses } from "@/services/class.service";
import { getStudents } from "@/services/student.service";
import { getDepartmentById } from "@/services/department.service";
import { getCourseById } from "@/services/course.service";
import { getAcademicSettings } from "@/services/settings.service";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function BatchDetailsPage({ params }) {
    const { batchId } = use(params);
    const { user, loading } = useAuth();
    const router = useRouter();

    const [batch, setBatch] = useState(null);
    const [classes, setClasses] = useState([]);
    const [students, setStudents] = useState([]);
    const [course, setCourse] = useState(null);
    const [department, setDepartment] = useState(null);
    const [academicSettings, setAcademicSettings] = useState(null);
    const [isPageLoading, setIsPageLoading] = useState(true);

    useEffect(() => {
        if (!loading && !user) router.push("/");
    }, [user, loading, router]);

    async function loadData() {
        if (!user || !batchId) return;
        setIsPageLoading(true);
        try {
            const batchData = await getBatchById(batchId);
            if (!batchData) return;

            setBatch(batchData);

            const [clsData, stuData, courseData, deptData, acadData] = await Promise.all([
                getClasses(user.orgId).then(list => list.filter(c => c.batchId === batchId)),
                getStudents(user.orgId, { batchId }),
                getCourseById(batchData.courseId),
                getDepartmentById(batchData.departmentId),
                getAcademicSettings(user.orgId)
            ]);

            setClasses(clsData);
            setStudents(stuData);
            setCourse(courseData);
            setDepartment(deptData);
            setAcademicSettings(acadData);
        } catch (error) {
            console.error("Error loading batch details:", error);
        } finally {
            setIsPageLoading(false);
        }
    }

    useEffect(() => {
        if (user) loadData();
    }, [user, batchId]);

    if (loading || isPageLoading) return <div className="p-8">Loading Batch Analytics...</div>;
    if (!batch) return <div className="p-8">Batch not found.</div>;

    // Dynamic Promotion Logic
    const startYear = batch.startYear || batch.batchStartYear;
    const currentYear = academicSettings ? (academicSettings.academicYear - startYear) + 1 : batch.currentYear;
    const currentSemester = academicSettings ? ((currentYear - 1) * 2) + academicSettings.semesterInYear : batch.currentSemester;

    const progress = (currentYear / batch.durationYears) * 100;

    return (
        <div className="container max-w-6xl">
            <header className="mb-12 flex justify-between items-start">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <Link href="/admin/batches" className="text-slate-400 hover:text-slate-600 transition-colors">
                            Batches
                        </Link>
                        <span className="text-slate-300">/</span>
                        <span className="text-slate-900 font-bold">{batch.courseName}</span>
                    </div>
                    <h1 className="text-4xl font-black text-slate-900 mb-2">
                        {batch.courseName} <span className="text-slate-300 ml-2">[{batch.startYear}-{batch.endYear}]</span>
                    </h1>
                    <div className="flex gap-4">
                        <p className="bg-blue-50 text-blue-600 px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider">
                            {department?.name || "Loading Dept..."}
                        </p>
                        <p className="bg-slate-100 text-slate-500 px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider">
                            {batch.status}
                        </p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <Link href={`/admin/batches/edit/${batchId}`} className="bg-slate-100 text-slate-600 px-6 py-3 rounded-xl font-bold hover:bg-slate-200 transition-all">
                        Edit Settings
                    </Link>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
                {/* Status Card */}
                <div className="card p-8 bg-slate-900 text-white border-none shadow-2xl shadow-slate-200">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-6">Current Lifecycle</p>
                    <div className="flex justify-between items-end mb-4">
                        <span className="text-4xl font-black">Year {currentYear}</span>
                        <span className="text-slate-400 font-bold uppercase text-xs tracking-widest">Sem {currentSemester}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mb-2">
                        <div className="h-full bg-blue-500 transition-all duration-1000" style={{ width: `${progress}%` }} />
                    </div>
                    <p className="text-xs text-slate-500 font-medium">Academic progress: {Math.round(progress)}% of {batch.durationYears} years completed</p>
                </div>

                {/* Stat Cards */}
                <div className="card p-8 flex flex-col justify-center">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">Total Enrollment</p>
                    <span className="text-5xl font-black text-slate-900">{students.length}</span>
                    <p className="text-sm text-slate-500 mt-2 font-medium">Registered students in this batch</p>
                </div>

                <div className="card p-8 flex flex-col justify-center">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">Class Units</p>
                    <span className="text-5xl font-black text-slate-900">{classes.length}</span>
                    <p className="text-sm text-slate-500 mt-2 font-medium">Active sections/divisions</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                {/* Sections List */}
                <section>
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-black text-slate-900">Active Sections</h2>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{classes.length} Sections</span>
                    </div>
                    <div className="space-y-4">
                        {classes.map(c => (
                            <div key={c.id} className="card p-6 flex justify-between items-center hover:translate-x-2 transition-transform cursor-pointer group">
                                <div>
                                    <h3 className="font-bold text-slate-800 text-lg group-hover:text-blue-600 transition-colors">Section {c.section}</h3>
                                    <p className="text-xs text-slate-400 font-medium">{c.name}</p>
                                </div>
                                <div className="text-right">
                                    <span className="bg-slate-50 text-slate-500 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                                        Active
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Student Roster Preview */}
                <section>
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-black text-slate-900">Student Roster</h2>
                        <Link href="/admin/students" className="text-xs font-bold text-blue-600 uppercase tracking-widest hover:underline">
                            Manage All
                        </Link>
                    </div>
                    <div className="card p-0 overflow-hidden">
                        <table className="w-full">
                            <thead className="bg-slate-50 border-b border-slate-100">
                                <tr>
                                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Roll</th>
                                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Name</th>
                                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Sec</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {students.slice(0, 10).map(s => (
                                    <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4 text-sm font-bold text-slate-600">{s.rollNo}</td>
                                        <td className="px-6 py-4 text-sm font-black text-slate-900">{s.name}</td>
                                        <td className="px-6 py-4 text-sm font-bold text-slate-400">{s.section}</td>
                                    </tr>
                                ))}
                                {students.length > 10 && (
                                    <tr>
                                        <td colSpan="3" className="px-6 py-4 text-center text-xs text-slate-400 font-medium bg-slate-50/50">
                                            + {students.length - 10} more students
                                        </td>
                                    </tr>
                                )}
                                {students.length === 0 && (
                                    <tr>
                                        <td colSpan="3" className="px-6 py-12 text-center text-slate-400 font-medium">
                                            No students enrolled in this batch yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </div>
    );
}
