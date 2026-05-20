"use client";

import { useState, useEffect, use } from "react";
import { getDepartmentById, updateDepartment } from "@/services/department.service";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { notifySuccess, notifyError } from "@/utils/notifications";

export default function ManageDepartmentPage({ params }) {
    const { deptId } = use(params);
    const { user, loading } = useAuth();
    const router = useRouter();
    const [name, setName] = useState("");
    const [hod, setHod] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingDept, setIsLoadingDept] = useState(true);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    useEffect(() => {
        async function fetchDept() {
            if (!deptId) return;
            const dept = await getDepartmentById(deptId);
            if (dept) {
                setName(dept.name);
                setHod(dept.hod || "");
            }
            setIsLoadingDept(false);
        }
        if (user) fetchDept();
    }, [user, deptId]);

    async function handleUpdate() {
        if (!name) return;
        setIsSubmitting(true);
        try {
            await updateDepartment(deptId, {
                name,
                hod,
                updatedAt: new Date()
            });
            notifySuccess("Department updated successfully!");
            setTimeout(() => router.push("/admin/departments/list"), 1000);
        } catch (error) {
            notifyError("Error updating department: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (loading || isLoadingDept) return <div className="p-8 text-center text-slate-500">Loading department data...</div>;
    if (!user) return null;

    return (
        <div className="container max-w-2xl">
            <div className="flex justify-between items-center mb-10">
                <div>
                    <h1 className="mb-0">Edit Department</h1>
                    <p className="text-slate-500 font-medium">Update academic division details</p>
                </div>
                <Link href="/admin/departments/list" className="bg-slate-100 text-slate-600 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-slate-200 transition-colors">
                    Back to List
                </Link>
            </div>

            <div className="card border-t-4 border-t-blue-600">
                <div className="space-y-6">
                    <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Department Name</label>
                        <input 
                            placeholder="e.g. Computer Science" 
                            value={name} 
                            onChange={(e) => setName(e.target.value)} 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Head of Dept (HOD)</label>
                        <input 
                            placeholder="e.g. Dr. Robert Fox" 
                            value={hod} 
                            onChange={(e) => setHod(e.target.value)} 
                        />
                    </div>
                    <div className="pt-4 flex gap-4">
                        <button onClick={handleUpdate} disabled={isSubmitting} className="flex-1 py-4 text-lg font-bold disabled:opacity-50">
                            {isSubmitting ? "Updating..." : "Update Department"}
                        </button>
                        <Link href="/admin/departments/list" className="px-8 py-4 bg-slate-100 text-slate-600 rounded-xl font-bold flex items-center justify-center hover:bg-slate-200 transition-colors">
                            Cancel
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
