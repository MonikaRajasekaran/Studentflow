"use client";

import { useState, useEffect, use } from "react";
import { getSubjects } from "@/services/subject.service";
import { getFaculty } from "@/services/faculty.service";
import { getMappingById, updateMapping } from "@/services/mapping.service";
import { getClasses } from "@/services/class.service";
import { getBatches } from "@/services/batch.service";
import { getDepartments } from "@/services/department.service";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { notifySuccess, notifyError, notifyWarning } from "@/utils/notifications";

export default function ManageMappingPage({ params }) {
    const { mappingId } = use(params);
    const { user, loading } = useAuth();
    const router = useRouter();
    const [subjects, setSubjects] = useState([]);
    const [faculty, setFaculty] = useState([]);
    const [classes, setClasses] = useState([]);
    const [batches, setBatches] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [selectedClassId, setSelectedClassId] = useState("");
    const [subjectId, setSubjectId] = useState("");
    const [facultyId, setFacultyId] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingMapping, setIsLoadingMapping] = useState(true);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    useEffect(() => {
        async function fetchData() {
            if (!user || !mappingId) return;
            const [sub, fac, cls, map, batchList, deptList] = await Promise.all([
                getSubjects(user.orgId),
                getFaculty(user.orgId),
                getClasses(user.orgId),
                getMappingById(mappingId),
                getBatches(user.orgId),
                getDepartments(user.orgId)
            ]);
            setSubjects(sub);
            setFaculty(fac);
            setClasses(cls);
            setBatches(batchList);
            setDepartments(deptList);
            if (map) {
                setSubjectId(map.subjectId);
                setFacultyId(map.facultyId);
                if (map.classId) setSelectedClassId(map.classId);
            }
            setIsLoadingMapping(false);
        }
        fetchData();
    }, [user, mappingId]);

    async function handleUpdate() {
        if (!subjectId || !facultyId) {
            notifyWarning("Please select both a subject and a faculty member.");
            return;
        }
        setIsSubmitting(true);
        try {
            await updateMapping(mappingId, {
                subjectId,
                facultyId,
                updatedAt: new Date()
            });
            notifySuccess("Mapping updated successfully!");
            setTimeout(() => router.push("/admin/mapping/list"), 1000);
        } catch (error) {
            notifyError("Error: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (loading || isLoadingMapping) return <div className="p-8 text-center text-slate-500 font-medium">Loading mapping data...</div>;
    if (!user) return null;

    return (
        <div className="container max-w-2xl">
            <header className="mb-12 flex justify-between items-center text-center">
                <div className="text-left">
                    <h1 className="mb-1">Edit Assignment</h1>
                    <p className="text-slate-500">Update subject-faculty connection</p>
                </div>
                <Link href="/admin/mapping/list" className="bg-slate-100 text-slate-600 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-slate-200 transition-colors">
                    Back to List
                </Link>
            </header>

            <div className="card space-y-8 border-t-4 border-t-blue-600">
                <div className="grid grid-cols-1 gap-6">
                    <div className="space-y-1 text-left">
                        <label className="text-[10px] font-bold text-blue-600 uppercase tracking-widest ml-1">Target Class</label>
                        <select
                            className="bg-white"
                            onChange={(e) => {
                                setSelectedClassId(e.target.value);
                                setSubjectId(""); 
                            }}
                            value={selectedClassId}
                        >
                            <option value="">Select a Class First</option>
                            {classes.map((c, index) => {
                                let deptId = c.departmentId;
                                if (!deptId) {
                                    const parentBatch = batches.find(b => b.id === c.batchId);
                                    deptId = parentBatch?.departmentId;
                                }
                                const dept = departments.find(d => d.id === deptId);
                                return (
                                    <option value={c.id} key={c.id || index}>
                                        {dept ? `${dept.name} - ` : ""}{c.name} • Sem {c.semester} • Section {c.section}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    <div className="space-y-1 text-left">
                        <label className="text-[10px] font-bold text-blue-600 uppercase tracking-widest ml-1">Academic Subject</label>
                        <select
                            className="bg-white"
                            onChange={(e) => setSubjectId(e.target.value)}
                            value={subjectId}
                            disabled={!selectedClassId}
                        >
                            <option value="">{selectedClassId ? "Select a Subject" : "Waiting for class selection..."}</option>
                            {(() => {
                                const cls = classes.find(c => c.id === selectedClassId);
                                return subjects.filter(s => 
                                    s.courseId === cls?.courseId && 
                                    s.semester === Number(cls?.semester)
                                ).map((s, index) => (
                                    <option value={s.id} key={s.id || index}>
                                        {s.subjectName} ({s.weeklyPeriods} Periods)
                                    </option>
                                ));
                            })()}
                        </select>
                    </div>

                    <div className="flex justify-center -my-2 relative">
                        <div className="h-10 w-10 bg-white border border-blue-200 rounded-full flex items-center justify-center text-blue-400 shadow-sm z-10">
                            🔗
                        </div>
                        <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-blue-100 -z-0"></div>
                    </div>

                    <div className="space-y-1 text-left">
                        <label className="text-[10px] font-bold text-blue-600 uppercase tracking-widest ml-1">Assigned Faculty</label>
                        <select
                            className="bg-white"
                            onChange={(e) => setFacultyId(e.target.value)}
                            value={facultyId}
                        >
                            <option value="">Select a Faculty Member</option>
                            {faculty.map((f, index) => (
                                <option value={f.id} key={f.id || index}>
                                    {f.name} • {departments.find(d => d.id === f.department)?.name || "General"}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="pt-4 flex gap-4">
                    <button onClick={handleUpdate} disabled={isSubmitting} className="flex-1 py-4 text-lg font-bold disabled:opacity-50">
                        {isSubmitting ? "Updating..." : "Update Assignment"}
                    </button>
                    <Link href="/admin/mapping/list" className="px-8 py-4 bg-slate-100 text-slate-600 rounded-xl font-bold flex items-center justify-center hover:bg-slate-200 transition-colors">
                        Cancel
                    </Link>
                </div>
            </div>
        </div>
    );
}
