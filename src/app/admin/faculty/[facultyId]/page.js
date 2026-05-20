"use client";

import { useState, useEffect, use } from "react";
import { getFacultyById, updateFaculty } from "@/services/faculty.service";
import { getDepartments } from "@/services/department.service";
import { useAuth } from "@/providers/authProvider";
import { auth } from "@/library/firebase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notiflix from "notiflix";
import { 
    LuBriefcase, 
    LuUser, 
    LuLock, 
    LuChevronLeft, 
    LuSave, 
    LuX 
} from "react-icons/lu";

export default function ManageFacultyPage({ params }) {
    const { facultyId } = use(params);
    const { user, loading } = useAuth();
    const router = useRouter();
    const [departments, setDepartments] = useState([]);
    const [form, setForm] = useState({
        name: "",
        phone: "",
        facultyId: "",
        departmentId: "",
        designation: "Assistant Professor",
        qualification: "",
        email: "",
        password: "", // Added password field
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingFaculty, setIsLoadingFaculty] = useState(true);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    useEffect(() => {
        async function fetchData() {
            if (!user || !facultyId) return;
            const [fac, deptsData] = await Promise.all([
                getFacultyById(facultyId),
                getDepartments(user.orgId)
            ]);
            if (fac) {
                setForm({
                    name: fac.name,
                    phone: fac.phone || "",
                    facultyId: fac.facultyId || "",
                    departmentId: fac.departmentId || fac.department || "",
                    designation: fac.designation || "Assistant Professor",
                    qualification: fac.qualification || "",
                    email: fac.email || "",
                    password: "", // Keep password empty on load
                });
            }
            setDepartments(deptsData);
            setIsLoadingFaculty(false);
        }
        fetchData();
    }, [user, facultyId]);

    function handleChange(e) {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    }

    async function handleUpdate() {
        if (!form.name) {
            Notiflix.Notify.failure("Full Name is required");
            return;
        }
        setIsSubmitting(true);
        try {
            // Get ID Token for Authorization
            const idToken = await auth.currentUser?.getIdToken();

            // Use API for synchronized update (Auth + Firestore)
            const res = await fetch("/api/users/update", {
                method: "POST",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${idToken}`
                },
                body: JSON.stringify({
                    uid: facultyId,
                    ...form
                })
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || "Update failed");
            }

            Notiflix.Notify.success("Faculty member updated successfully!");
            router.push("/admin/faculty/list");
        } catch (error) {
            Notiflix.Notify.failure("Error updating faculty: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (loading || isLoadingFaculty) return (
        <div className="p-12 text-center flex flex-col items-center gap-4">
            <div className="h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-500 font-bold animate-pulse text-xs uppercase tracking-widest">Finding faculty profile...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-2xl pb-20">
            <header className="mb-12 flex justify-between items-center animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <h1 className="mb-2 text-4xl font-black text-slate-900 tracking-tight">Edit Faculty</h1>
                    <p className="text-slate-500 font-medium italic">Update teaching staff profile for {form.name}</p>
                </div>
                <Link href="/admin/faculty/list" className="bg-slate-100 text-slate-600 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all flex items-center gap-2">
                    <LuChevronLeft className="h-3 w-3" /> Back to Faculty List
                </Link>
            </header>

            <div className="card space-y-8 p-10 shadow-2xl shadow-slate-200/50 border border-slate-100/50 rounded-[3rem]">
                <div className="animate-in fade-in slide-in-from-left-4 duration-500">
                    <h2 className="text-lg text-blue-600 mb-6 font-black flex items-center gap-3">
                        <span className="bg-blue-100 text-blue-600 h-10 w-10 rounded-2xl flex items-center justify-center text-sm shadow-sm">
                            <LuBriefcase className="h-5 w-5" />
                        </span>
                        Professional Info
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Employee ID</label>
                            <input name="facultyId" value={form.facultyId} className="bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all w-full" placeholder="FAC-XXXX" onChange={handleChange} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Designation</label>
                            <select name="designation" onChange={handleChange} value={form.designation} className="w-full bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all appearance-none">
                                <option>Assistant Professor</option>
                                <option>Associate Professor</option>
                                <option>Professor</option>
                                <option>Lecturer</option>
                                <option>HOD</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="animate-in fade-in slide-in-from-left-4 duration-500 delay-75">
                    <h2 className="text-lg text-blue-600 mb-6 font-black flex items-center gap-3">
                        <span className="bg-blue-100 text-blue-600 h-10 w-10 rounded-2xl flex items-center justify-center text-sm shadow-sm">
                            <LuUser className="h-5 w-5" />
                        </span>
                        Profile Details
                    </h2>
                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Full Name</label>
                            <input name="name" value={form.name} className="bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all w-full" placeholder="Dr. Sarah Wilson" onChange={handleChange} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Department</label>
                                <select name="departmentId" onChange={handleChange} value={form.departmentId} className="w-full bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all appearance-none">
                                    <option value="">Select Department</option>
                                    {departments.map(d => (
                                        <option key={d.id} value={d.id}>{d.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Qualification</label>
                                <input name="qualification" value={form.qualification} className="bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all w-full" placeholder="Ph.D in AI" onChange={handleChange} />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Phone Number</label>
                            <input name="phone" value={form.phone} className="bg-slate-50/50 border-slate-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all w-full" placeholder="+91 XXXXX XXXXX" onChange={handleChange} />
                        </div>
                    </div>
                </div>

                <div className="pt-6 border-t border-slate-100 animate-in fade-in slide-in-from-left-4 duration-500 delay-150">
                    <h2 className="text-lg text-blue-600 mb-6 font-black flex items-center gap-3">
                        <span className="bg-blue-100 text-blue-600 h-10 w-10 rounded-2xl flex items-center justify-center text-sm shadow-sm">
                            <LuLock className="h-5 w-5" />
                        </span>
                        Account Credentials
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Official Email</label>
                            <input name="email" value={form.email} readOnly className="bg-slate-100 cursor-not-allowed opacity-70 border-slate-200 rounded-xl px-4 py-3 w-full" />
                            <p className="text-[9px] text-slate-400 mt-1 italic leading-relaxed">* Email cannot be changed as it is linked to the authentication account.</p>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em]">Reset Password</label>
                            <input name="password" type="password" value={form.password} className="bg-white border-blue-100 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-blue-500/20 transition-all w-full" placeholder="•••••••• (Leave blank to keep current)" onChange={handleChange} />
                            <p className="text-[9px] text-slate-400 mt-1 italic leading-relaxed">* Update password only if required for reset.</p>
                        </div>
                    </div>
                </div>

                <div className="pt-8 flex gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-300">
                    <button onClick={handleUpdate} disabled={isSubmitting} className="flex-1 py-4 text-[10px] font-black uppercase tracking-[0.2em] bg-slate-900 text-white rounded-2xl hover:bg-black transition-all shadow-xl shadow-slate-200 disabled:opacity-50 flex items-center justify-center gap-3">
                        <LuSave className="h-4 w-4" /> {isSubmitting ? "Updating..." : "Update Faculty Profile"}
                    </button>
                    <Link href="/admin/faculty/list" className="px-10 py-4 bg-white text-slate-600 border border-slate-200 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-slate-50 transition-all flex items-center gap-2">
                        <LuX className="h-3 w-3" /> Cancel
                    </Link>
                </div>
            </div>
        </div>
    );
}
