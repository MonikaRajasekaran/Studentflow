"use client";

import { useState, useEffect, use } from "react";
import { getStudentById, updateStudent } from "@/services/student.service";
import { getClasses } from "@/services/class.service";
import { getBatches } from "@/services/batch.service";
import { getDepartments } from "@/services/department.service";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import { auth } from "@/library/firebase";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuSchool,
    LuLayoutGrid,
    LuUsers,
    LuChevronLeft,
    LuSave,
    LuX,
    LuUser,
    LuActivity
} from "react-icons/lu";

export default function ManageStudentPage({ params }) {
    const { studentId } = use(params);
    const { user, loading } = useAuth();
    const router = useRouter();
    const [classes, setClasses] = useState([]);
    const [batches, setBatches] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [form, setForm] = useState({
        studentId: "",
        rollNo: "",
        name: "",
        phone: "",
        batchId: "",
        classId: "",
        currentYear: 1,
        currentSemester: 1,
        section: "A",
        parentName: "",
        parentPhone: "",
        admissionYear: "",
        email: "",
        password: "", 
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingStudent, setIsLoadingStudent] = useState(true);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    useEffect(() => {
        async function fetchData() {
            if (!user || !studentId) return;
            const [stu, clsData, batchData, deptData] = await Promise.all([
                getStudentById(studentId),
                getClasses(user.orgId),
                getBatches(user.orgId),
                getDepartments(user.orgId)
            ]);

            setClasses(clsData);
            setBatches(batchData);
            setDepartments(deptData);

            if (stu) {
                setForm({
                    studentId: stu.studentId || "",
                    rollNo: stu.rollNo || "",
                    name: stu.name || "",
                    phone: stu.phone || "",
                    batchId: stu.batchId || "",
                    classId: stu.classId || "",
                    currentSemester: stu.currentSemester || 1,
                    currentYear: stu.currentYear || 1,
                    section: stu.section || "A",
                    parentName: stu.parentName || "",
                    parentPhone: stu.parentPhone || "",
                    admissionYear: stu.admissionYear || "",
                    email: stu.email || "",
                    password: "", // Keep password empty on load
                });
            }
            setIsLoadingStudent(false);
        }
        fetchData();
    }, [user, studentId]);

    function handleChange(e) {
        const { name, value } = e.target;
        setForm(prev => {
            const updated = { ...prev, [name]: value };

            if (name === "classId" && value) {
                const selectedClass = classes.find(c => c.id === value);
                if (selectedClass) {
                    updated.currentSemester = selectedClass.semester || 1;
                    updated.currentYear = selectedClass.year || 1;
                    updated.section = selectedClass.section || "A";
                    updated.batchId = selectedClass.batchId || prev.batchId;
                }
            }
            return updated;
        });
    }

    async function handleUpdate() {
        if (!form.name || !form.classId) {
            Notiflix.Notify.failure("Name and Class are required");
            return;
        }
        setIsSubmitting(true);
        try {
            // Get ID Token from Auth Directly (Fix: user.getIdToken error)
            const idToken = await auth.currentUser?.getIdToken();

            if (!idToken) throw new Error("Authentication synchronization failed");

            // Use API for synchronized update (Auth + Firestore)
            const res = await fetch("/api/users/update", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${idToken}`
                },
                body: JSON.stringify({
                    uid: studentId,
                    ...form
                })
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || "Update failed");
            }

            Notiflix.Notify.success("Student record updated successfully!");
            router.push("/admin/students/list");
        } catch (error) {
            Notiflix.Notify.failure("Error updating student: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (loading || isLoadingStudent) return (
        <div className="p-12 text-center flex flex-col items-center gap-4">
            <div className="h-12 w-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-500 font-black animate-pulse uppercase tracking-widest text-xs">Finding student profile...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-3xl pb-20">
            <header className="mb-12 flex justify-between items-center animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Modify Student</h1>
                    <p className="text-slate-500 font-medium italic">Update academic and personal records for {form.name}</p>
                </div>
                <Link href="/admin/students/list" className="bg-slate-100 text-slate-600 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all flex items-center gap-2">
                    <LuChevronLeft className="h-3 w-3" /> Back to Archive
                </Link>
            </header>

            <div className="card space-y-10 p-10 shadow-2xl shadow-slate-200/50 border border-slate-100/50 rounded-[3rem]">
                {/* 1. Academic Identity */}
                <div className="animate-in fade-in slide-in-from-left-4 duration-500">
                    <h2 className="text-lg text-blue-600 mb-8 font-black flex items-center gap-3">
                        <span className="bg-blue-100 text-blue-600 h-10 w-10 rounded-2xl flex items-center justify-center text-sm shadow-sm">
                            <LuSchool className="h-5 w-5" />
                        </span>
                        Institutional Identity
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Student ID</label>
                            <input name="studentId" value={form.studentId} className="bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all" placeholder="STU-2024-XXX" onChange={handleChange} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Roll Number</label>
                            <input name="rollNo" value={form.rollNo} className="bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all" placeholder="45" onChange={handleChange} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Admission Year</label>
                            <input name="admissionYear" value={form.admissionYear} className="bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all" onChange={handleChange} />
                        </div>
                    </div>
                </div>

                {/* 2. Personal Profile */}
                <div className="animate-in fade-in slide-in-from-left-4 duration-500 delay-75">
                    <h2 className="text-lg text-blue-600 mb-8 font-black flex items-center gap-3">
                        <span className="bg-blue-100 text-blue-600 h-10 w-10 rounded-2xl flex items-center justify-center text-sm shadow-sm">
                            <LuUser className="h-5 w-5" />
                        </span>
                        Personal Profile
                    </h2>
                    <div className="space-y-6">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Full Name</label>
                            <input name="name" value={form.name} className="bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all w-full" placeholder="Alex Johnson" onChange={handleChange} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Email Address</label>
                                <input name="email" value={form.email} readOnly className="bg-slate-100 cursor-not-allowed opacity-70 border-slate-200 rounded-xl px-4 py-3" />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Phone Number</label>
                                <input name="phone" value={form.phone} className="bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all w-full" placeholder="+91 XXXXX XXXXX" onChange={handleChange} />
                            </div>
                        </div>
                        <div className="space-y-1.5 pt-4">
                            <label className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em]">Reset Password</label>
                            <input name="password" type="password" value={form.password} className="bg-white border-blue-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all w-full" placeholder="•••••••• (Leave blank to keep current)" onChange={handleChange} />
                            <p className="text-[9px] text-slate-400 mt-1 italic">* Enter a new password only if you wish to reset it for this student.</p>
                        </div>
                    </div>
                </div>

                {/* 3. Placement */}
                <div className="animate-in fade-in slide-in-from-left-4 duration-500 delay-150">
                    <h2 className="text-lg text-blue-600 mb-8 font-black flex items-center gap-3">
                        <span className="bg-blue-100 text-blue-600 h-10 w-10 rounded-2xl flex items-center justify-center text-sm shadow-sm">
                            <LuLayoutGrid className="h-5 w-5" />
                        </span>
                        Academic Placement
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Current Year / Sem</label>
                            <div className="flex items-center gap-2">
                                <input name="currentYear" type="number" value={form.currentYear} onChange={handleChange} className="w-20 bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all font-black" />
                                <span className="text-slate-300">/</span>
                                <input name="currentSemester" type="number" value={form.currentSemester} onChange={handleChange} className="w-20 bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all font-black" />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Target Class</label>
                            <select name="classId" onChange={handleChange} value={form.classId} className="w-full bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all appearance-none font-bold">
                                <option value="">Select Class</option>
                                {classes.filter(c => !form.batchId || c.batchId === form.batchId).map(c => {
                                    const batch = batches.find(b => b.id === c.batchId);
                                    const dept = departments.find(d => d.id === (c.departmentId || batch?.departmentId));
                                    const courseStr = c.courseName || c.name?.split(' -')[0] || "Program";
                                    const deptStr = (dept?.name || "General Division").toUpperCase();
                                    const yearStr = c.year || Math.ceil((c.semester || 1) / 2);
                                    const semStr = c.semester || 1;
                                    const secStr = c.section || "A";
                                    return (
                                        <option key={c.id} value={c.id}>
                                            {`${courseStr} - ${deptStr} • YEAR ${yearStr} • SEM ${semStr} (Sec ${secStr})`}
                                        </option>
                                    );
                                })}
                            </select>
                        </div>
                    </div>
                </div>

                {/* 4. Guardian */}
                <div className="bg-slate-50 -mx-10 -mb-10 p-10 border-t border-slate-100 rounded-b-[3rem] animate-in fade-in slide-in-from-bottom-4 duration-500 delay-300">
                    <h2 className="text-lg text-slate-700 mb-8 font-black flex items-center gap-3">
                        <span className="bg-slate-200 text-slate-600 h-10 w-10 rounded-2xl flex items-center justify-center text-sm shadow-sm">
                            <LuUsers className="h-5 w-5" />
                        </span>
                        Guardian Information
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Parent/Guardian Name</label>
                            <input name="parentName" value={form.parentName} className="bg-white border-slate-200 shadow-sm rounded-xl px-4 py-3 outline-none w-full" placeholder="Michael Johnson" onChange={handleChange} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Parent Phone</label>
                            <input name="parentPhone" value={form.parentPhone} className="bg-white border-slate-200 shadow-sm rounded-xl px-4 py-3 outline-none w-full" placeholder="+91 XXXXX XXXXX" onChange={handleChange} />
                        </div>
                    </div>

                    <div className="flex gap-4 mt-12">
                        <button onClick={handleUpdate} disabled={isSubmitting} className="flex-1 py-4 text-[10px] font-black uppercase tracking-[0.2em] bg-slate-900 text-white rounded-2xl hover:bg-black transition-all shadow-xl shadow-slate-200 disabled:opacity-50 flex items-center justify-center gap-3">
                            <LuSave className="h-4 w-4" /> {isSubmitting ? "Updating..." : "Commit Changes"}
                        </button>
                        <Link href="/admin/students/list" className="px-10 py-4 bg-white text-slate-600 border border-slate-200 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-slate-50 transition-all flex items-center gap-2">
                            <LuX className="h-3 w-3" /> Discard
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
