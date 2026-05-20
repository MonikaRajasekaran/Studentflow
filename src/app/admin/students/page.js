"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import { auth } from "@/library/firebase";
import { getClasses } from "@/services/class.service";
import { getAcademicSettings } from "@/services/settings.service";
import { getBatches, ensureBatchExists } from "@/services/batch.service";
import { getCourses } from "@/services/course.service";
import { getDepartments } from "@/services/department.service";
import { getSections } from "@/services/section.service";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuUserPlus,
    LuUpload,
    LuFileSpreadsheet,
    LuActivity,
    LuCircleCheck,
    LuTriangleAlert,
    LuDownload,
    LuUsers,
    LuChevronLeft,
    LuFingerprint,
    LuMail,
    LuLock,
    LuPhone,
    LuGraduationCap,
    LuBuilding2,
    LuBriefcase,
    LuLayers,
    LuTarget,
    LuUser
} from "react-icons/lu";

import SingleEnrollmentForm from "@/components/admin/SingleEnrollmentForm";
import BulkEnrollmentForm from "@/components/admin/BulkEnrollmentForm";

export default function CreateStudentPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [mode, setMode] = useState("single"); // 'single' or 'bulk'
    const [form, setForm] = useState({
        studentId: "",
        rollNo: "",
        name: "",
        email: "",
        password: "",
        phone: "",
        departmentId: "",
        courseId: "",
        startYear: new Date().getFullYear(),
        durationYears: 3,
        classId: "",
        currentSemester: 1,
        currentYear: 1,
        section: "",
        parentName: "",
        parentPhone: "",
        admissionYear: new Date().getFullYear().toString(),
        totalSemesters: 6,
    });

    const [bulkText, setBulkText] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [progress, setProgress] = useState({ current: 0, total: 0 });
    const [classes, setClasses] = useState([]);
    const [courses, setCourses] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [academicSettings, setAcademicSettings] = useState(null);
    const [availableSections, setAvailableSections] = useState([]);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (!user) return;
        Promise.all([
            getClasses(user.orgId),
            getCourses(user.orgId),
            getDepartments(user.orgId),
            getAcademicSettings(user.orgId)
        ]).then(([cls, courseList, depts, settings]) => {
            setClasses(cls);
            setCourses(courseList);
            setDepartments(depts);
            setAcademicSettings(settings);
        });
    }, [user]);

    useEffect(() => {
        if (availableSections.length > 0 && !form.section) {
            setForm(prev => ({ ...prev, section: availableSections[0].name }));
        }
    }, [availableSections]);

    function handleChange(e) {
        const { name, value } = e.target;
        setForm(prev => {
            const updated = { ...prev, [name]: value };

            if (name === "courseId" && value) {
                const selectedCourse = courses.find(c => c.id === value);
                if (selectedCourse) {
                    updated.durationYears = selectedCourse.durationYears || 3;
                    updated.totalSemesters = selectedCourse.totalSemesters || (updated.durationYears * 2);
                }
            }

            if (name === "courseId") {
                const courseIdVal = value;
                const yearVal = updated.startYear;
                
                if (academicSettings) {
                    const calcYear = (academicSettings.academicYear - yearVal) + 1;
                    const calcSem = ((calcYear - 1) * 2) + academicSettings.semesterInYear;
                    updated.currentYear = Math.max(1, calcYear);
                    updated.currentSemester = Math.max(1, calcSem);
                }

                // Fetch Sections for the Course (Program level)
                if (courseIdVal) {
                    getSections(user.orgId, courseIdVal).then(setAvailableSections);
                }
            }

            if (name === "startYear") {
                const yearVal = Number(value);
                updated.admissionYear = value.toString();

                if (academicSettings) {
                    const calcYear = (academicSettings.academicYear - yearVal) + 1;
                    const calcSem = ((calcYear - 1) * 2) + academicSettings.semesterInYear;
                    updated.currentYear = Math.max(1, calcYear);
                    updated.currentSemester = Math.max(1, calcSem);
                }
            }

            return updated;
        });
    }

    async function createStudent() {
        if (!user) return;
        if (!form.courseId || !form.departmentId || !form.startYear) {
            return Notiflix.Notify.warning("Department, Course and Start Year are required.");
        }

        setIsSubmitting(true);
        try {
            // Guarantee admissionYear is perfectly synchronized to startYear
            const syncedAdmissionYear = form.startYear.toString();

            // 1. Ensure Batch Exists (Automated Batch Management)
            const batchId = await ensureBatchExists(user.orgId, {
                courseId: form.courseId,
                departmentId: form.departmentId,
                startYear: form.startYear,
                durationYears: form.durationYears
            });

            // 2. Find or Create Class for this batch (Default to Section A, Sem 1)
            const batchClasses = classes.filter(c => c.batchId === batchId);
            let targetClassId = batchClasses.find(c => c.section === form.section)?.id;
            
            if (!targetClassId && batchClasses.length > 0) {
                targetClassId = batchClasses[0].id;
            }

            const token = await auth.currentUser?.getIdToken();
            const res = await fetch("/api/users/create", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...form,
                    admissionYear: syncedAdmissionYear,
                    batchId,
                    classId: targetClassId || "",
                    role: "STUDENT",
                    orgId: user.orgId
                })
            });

            if (!res.ok) {
                const errorData = await res.text();
                let errorMessage = "Failed to create student account";
                try {
                    const json = JSON.parse(errorData);
                    errorMessage = json.error || json.message || errorMessage;
                } catch (e) {
                    console.error("Non-JSON API Error:", errorData);
                }
                throw new Error(errorMessage);
            }

            const data = await res.json();

            Notiflix.Notify.success("Student Identity Synchronized Successfully!");
            router.push("/admin/students/list");
        } catch (error) {
            Notiflix.Notify.failure("Synchronization Error: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleBulkEnroll() {
        if (!user) return;
        if (!bulkText.trim()) return Notiflix.Notify.warning("Registry data required for bulk synchronization");

        const allLines = bulkText.split("\n").map(l => l.trim()).filter(l => l);
        if (allLines.length === 0) return;

        // 1. Detect Header — only check the very first line to avoid false positives
        const firstLine = allLines[0];
        const firstLineLower = firstLine.toLowerCase();
        const looksLikeHeader = 
            (firstLineLower.includes("name") || firstLineLower.includes("roll")) &&
            (firstLineLower.includes("email") || firstLineLower.includes("id") || firstLineLower.includes("dept"));
        const headerLine = looksLikeHeader ? firstLine : null;

        let indices = {
            name: 0, rollNo: 1, studentId: 2, email: 3, password: 4, 
            department: 5, course: 6, year: 7, section: 8, phone: 9, admYear: 10
        };

        if (headerLine) {
            const cols = headerLine.split(/[,\t;]/).map(s => s.trim().toLowerCase());
            const findIdx = (terms) => {
                for (const term of terms) {
                    const idx = cols.findIndex(c => c.includes(term));
                    if (idx !== -1) return idx;
                }
                return -1;
            };

            indices.name = findIdx(["name"]);
            indices.rollNo = findIdx(["roll"]);
            indices.studentId = findIdx(["student", "id"]);
            indices.email = findIdx(["email"]);
            indices.password = findIdx(["pass"]);
            indices.department = findIdx(["dept", "department"]);
            indices.course = findIdx(["course", "batch"]);
            indices.year = findIdx(["year"]);
            indices.section = findIdx(["section"]);
            indices.phone = findIdx(["phone", "contact", "mobile"]);
            indices.admYear = findIdx(["admyear", "admission", "intake", "start"]);

            if (indices.name === -1) indices.name = 0;
            if (indices.rollNo === -1) indices.rollNo = 1;
            if (indices.studentId === -1) indices.studentId = 2;
        }

        const rawLines = allLines.filter(l => l !== headerLine);
        const dataLines = [];
        let lineIdx = 0;
        
        while (lineIdx < rawLines.length) {
            const currentLine = rawLines[lineIdx];
            const currentCols = currentLine.split(/[,\t;]/).map(s => s.trim());
            
            // Excel Wrap Case 1: Name is wrapped (1 col) AND Course is wrapped (second part in next line)
            if (
                currentCols.length === 1 && 
                lineIdx + 2 < rawLines.length &&
                rawLines[lineIdx + 1].split(/[,\t;]/).length === 7 &&
                rawLines[lineIdx + 2].split(/[,\t;]/).length === 5
            ) {
                const cols2 = rawLines[lineIdx + 1].split(/[,\t;]/).map(s => s.trim());
                const cols3 = rawLines[lineIdx + 2].split(/[,\t;]/).map(s => s.trim());
                
                const reconstructedRow = [
                    `${currentCols[0]} ${cols2[0]}`, // Name
                    cols2[1],                        // RollNo
                    cols2[2],                        // StudentID
                    cols2[3],                        // Email
                    cols2[4],                        // Password
                    cols2[5],                        // Department
                    `${cols2[6]} ${cols3[0]}`,       // Course
                    cols3[1],                        // Year
                    cols3[2],                        // Section
                    cols3[3],                        // Phone
                    cols3[4]                         // AdmYear
                ].join(",");
                
                dataLines.push(reconstructedRow);
                lineIdx += 3;
                continue;
            }
            
            // Excel Wrap Case 2: Name is not wrapped (7 cols) AND Course is wrapped (second part in next line)
            if (
                currentCols.length === 7 && 
                lineIdx + 1 < rawLines.length &&
                rawLines[lineIdx + 1].split(/[,\t;]/).length === 5
            ) {
                const cols2 = rawLines[lineIdx + 1].split(/[,\t;]/).map(s => s.trim());
                
                const reconstructedRow = [
                    currentCols[0],                  // Name
                    currentCols[1],                  // RollNo
                    currentCols[2],                  // StudentID
                    currentCols[3],                  // Email
                    currentCols[4],                  // Password
                    currentCols[5],                  // Department
                    `${currentCols[6]} ${cols2[0]}`, // Course
                    cols2[1],                        // Year
                    cols2[2],                        // Section
                    cols2[3],                        // Phone
                    cols2[4]                         // AdmYear
                ].join(",");
                
                dataLines.push(reconstructedRow);
                lineIdx += 2;
                continue;
            }
            
            dataLines.push(currentLine);
            lineIdx += 1;
        }

        setIsSubmitting(true);
        setProgress({ current: 0, total: dataLines.length });

        // 1. Pre-discover and pre-ensure all needed batches sequentially to completely prevent parallel race conditions
        const uniqueBatchesToEnsure = [];
        const batchKeys = new Set();
        const normalize = (str) => str?.toString().toLowerCase().replace(/[^a-z0-9]/g, "") || "";

        for (const line of dataLines) {
            const cols = line.split(/[,\t;]/).map(s => s.trim());
            if (cols.length < 3) continue;

            const deptVal = indices.department !== -1 ? normalize(cols[indices.department]) : "";
            const courseVal = indices.course !== -1 ? normalize(cols[indices.course]) : "";
            const admYearVal = indices.admYear !== -1 ? Number(cols[indices.admYear]) : Number(form.admissionYear);

            const matchedCourse = courses.find(c => {
                const normCourse = normalize(c.name);
                const dept = departments.find(d => d.id === c.departmentId);
                const normDept = normalize(dept?.name);
                return (deptVal && courseVal && (normDept === deptVal || normDept.includes(deptVal)) && (normCourse === courseVal || normCourse.includes(courseVal) || courseVal.includes(normCourse))) ||
                       (!deptVal && courseVal && (normCourse === courseVal || normCourse.includes(courseVal) || courseVal.includes(normCourse)));
            }) || courses.find(c => c.id === form.courseId);

            if (matchedCourse && admYearVal) {
                const key = `${matchedCourse.id}-${admYearVal}`;
                if (!batchKeys.has(key)) {
                    batchKeys.add(key);
                    uniqueBatchesToEnsure.push({
                        courseId: matchedCourse.id,
                        departmentId: matchedCourse.departmentId,
                        startYear: admYearVal,
                        durationYears: matchedCourse.durationYears || 3
                    });
                }
            }
        }

        // Sequential resolution of batches
        const resolvedBatches = {};
        for (const bReq of uniqueBatchesToEnsure) {
            try {
                const key = `${bReq.courseId}-${bReq.startYear}`;
                resolvedBatches[key] = await ensureBatchExists(user.orgId, bReq);
            } catch (err) {
                console.error("Batch creation failure during pre-resolution:", err);
            }
        }

        let successCount = 0;
        let errors = [];

        // OPTIMIZATION: Process in parallel chunks of 5
        const CHUNK_SIZE = 5;
        for (let i = 0; i < dataLines.length; i += CHUNK_SIZE) {
            const chunk = dataLines.slice(i, i + CHUNK_SIZE);
            const tasks = chunk.map(async (line, lineIdx) => {
                const globalIdx = i + lineIdx;
                const cols = line.split(/[,\t;]/).map(s => s.trim());
                if (cols.length < 3) return;

                let name = cols[indices.name];
                let rollNo = cols[indices.rollNo];
                let studentId = cols[indices.studentId];
                let email = indices.email !== -1 ? cols[indices.email] : "";
                let password = indices.password !== -1 ? cols[indices.password] : "";
                let phone = indices.phone !== -1 ? cols[indices.phone] : "";
                let admissionYear = indices.admYear !== -1 ? cols[indices.admYear] : form.admissionYear;
                let section = indices.section !== -1 ? cols[indices.section] : form.section;

                let dBatchId = ""; // batchId is resolved dynamically, never from form
                let dYear = form.currentYear;
                let dSem = form.currentSemester;
                let dDepartmentId = form.departmentId;
                let dCourseId = form.courseId;

                // Discovery logic (Robust version)
                try {
                    const deptVal = indices.department !== -1 ? normalize(cols[indices.department]) : "";
                    const courseVal = indices.course !== -1 ? normalize(cols[indices.course]) : "";
                    const admYearVal = indices.admYear !== -1 ? Number(cols[indices.admYear]) : Number(form.admissionYear);

                    // 1. Identify Course & Department
                    const matchedCourse = courses.find(c => {
                        const normCourse = normalize(c.name);
                        const dept = departments.find(d => d.id === c.departmentId);
                        const normDept = normalize(dept?.name);
                        return (deptVal && courseVal && (normDept === deptVal || normDept.includes(deptVal)) && (normCourse === courseVal || normCourse.includes(courseVal) || courseVal.includes(normCourse))) ||
                               (!deptVal && courseVal && (normCourse === courseVal || normCourse.includes(courseVal) || courseVal.includes(normCourse)));
                    }) || courses.find(c => c.id === form.courseId);

                    if (matchedCourse && admYearVal) {
                        dDepartmentId = matchedCourse.departmentId;
                        dCourseId = matchedCourse.id;

                        // 2. Fetch pre-ensured batch from cache
                        const key = `${matchedCourse.id}-${admYearVal}`;
                        dBatchId = resolvedBatches[key];

                        // 3. Calculate this student's specific placement
                        if (academicSettings) {
                            dYear = Math.max(1, (academicSettings.academicYear - admYearVal) + 1);
                            dSem = Math.max(1, ((dYear - 1) * 2) + academicSettings.semesterInYear);
                            const dur = matchedCourse.durationYears || 3;
                            dYear = Math.min(dYear, dur);
                            dSem = Math.min(dSem, dur * 2);
                        }
                    }
                } catch (discoveryError) {
                    console.error("Discovery Error:", discoveryError);
                }

                if (!name || !rollNo || !studentId || !dBatchId) {
                    errors.push(`Line ${globalIdx + 1} (${name || 'Unknown'}): Identity or Placement Mismatch`);
                    return;
                }

                try {
                    const token = await auth.currentUser?.getIdToken();
                    const res = await fetch("/api/users/create", {
                        method: "POST",
                        headers: { 
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            // Explicit clean payload — no ...form spread to avoid stale single-mode fields
                            batchId: dBatchId, 
                            classId: "", 
                            departmentId: dDepartmentId,
                            courseId: dCourseId,
                            name, 
                            rollNo, 
                            studentId,
                            email: email || `${studentId.toLowerCase()}@institution.com`,
                            phone: phone || "", 
                            password: password || "Student@123",
                            admissionYear: admissionYear || form.admissionYear,
                            currentSemester: dSem,
                            currentYear: dYear,
                            section: section || "A",
                            role: "STUDENT", 
                            orgId: user.orgId
                        })
                    });
                    if (res.ok) successCount++;
                    else {
                        const err = await res.json();
                        errors.push(`${name}: ${err.error}`);
                    }
                } catch (e) {
                    errors.push(`${name}: Network error`);
                }
            });

            await Promise.all(tasks);
            setProgress(prev => ({ ...prev, current: Math.min(i + CHUNK_SIZE, dataLines.length) }));
        }

        if (errors.length > 0) {
            Notiflix.Report.info(
                'Bulk Intake Summary',
                `Enrolled ${successCount} students. ${errors.length} anomalies detected:<br><br>${errors.join('<br>')}`,
                'Acknowledged',
                () => {
                    if (successCount > 0) {
                        router.push("/admin/students/list");
                    }
                }
            );
        } else {
            Notiflix.Notify.success(`Successfully enrolled all ${successCount} students!`);
            router.push("/admin/students/list");
        }
        setIsSubmitting(false);
    }

    const downloadTemplate = () => {
        const headers = "Name, RollNo, StudentID, Email, Password, Department, Course, Year, Section, Phone, AdmYear";
        const content = `${headers}\nJohn Doe, 1, STU001, john@institution.com, Student@123, Mathematics, B.Sc, 1, A, 9876543210, 2024`;
        const blob = new Blob([content], { type: "text/csv" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = "student_enrollment_template.csv"; a.click();
    };

    if (loading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-blue-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Loading the student directory...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-6xl pb-32 pt-8">
            <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <div className="flex items-center gap-4 mb-2">
                        <LuUserPlus className="h-10 w-10 text-blue-600" />
                        <h1 className="text-5xl font-black text-slate-900 tracking-tight">Student Enrollment</h1>
                    </div>
                    <p className="text-slate-500 font-medium italic ml-14">Register new students into the institutional academic database</p>
                </div>
                <Link href="/admin/students/list" className="bg-white border border-slate-200 text-slate-600 px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-sm flex items-center gap-3 active:scale-95 hover:bg-slate-50 transition-all">
                    <LuUsers className="h-4 w-4 text-blue-500" /> View All Students
                </Link>
            </header>

            {/* Mode Selector */}
            <div className="flex gap-2 mb-12 bg-slate-100 p-2 rounded-2xl w-fit animate-in fade-in slide-in-from-left-4 duration-700">
                <button onClick={() => setMode("single")} className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 ${mode === "single" ? "bg-white text-blue-600 shadow-xl" : "text-slate-500 hover:text-slate-700"}`}>
                    <LuUserPlus className="h-3 w-3" /> Single Entry
                </button>
                <button onClick={() => setMode("bulk")} className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 ${mode === "bulk" ? "bg-white text-blue-600 shadow-xl" : "text-slate-500 hover:text-slate-700"}`}>
                    <LuFileSpreadsheet className="h-3 w-3" /> Bulk Intake
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {mode === "single" && (
                    <aside className="lg:col-span-4 animate-in fade-in slide-in-from-left-8 duration-1000">
                        <div className="bg-slate-900 p-10 rounded-[3rem] text-white shadow-2xl shadow-slate-200 overflow-hidden relative group">
                            <LuBuilding2 className="absolute -right-8 -top-8 h-32 w-32 text-blue-500 opacity-10 group-hover:rotate-12 transition-transform duration-700" />
                            <h2 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em] mb-8 pb-4 border-b border-white/5 flex items-center gap-2 relative z-10">
                                <LuTarget className="h-3 w-3" /> Academic Placement
                            </h2>
                            <div className="space-y-8 relative z-10">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Department</label>
                                    <select name="departmentId" onChange={handleChange} value={form.departmentId} className="w-full bg-white/10 border-none rounded-2xl px-6 py-5 text-sm font-black text-white focus:ring-4 focus:ring-blue-500/20 transition-all outline-none appearance-none cursor-pointer">
                                        <option className="text-slate-900" value="">Select Academic Unit</option>
                                        {departments.map(d => (
                                            <option className="text-slate-900 font-medium" key={d.id} value={d.id}>{d.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Degree Program</label>
                                    <select name="courseId" onChange={handleChange} value={form.courseId} className="w-full bg-white/10 border-none rounded-2xl px-6 py-5 text-sm font-black text-white focus:ring-4 focus:ring-blue-500/20 transition-all outline-none appearance-none cursor-pointer disabled:opacity-30" disabled={!form.departmentId}>
                                        <option className="text-slate-900" value="">{form.departmentId ? "Select Course" : "Awaiting Dept..."}</option>
                                        {courses.filter(c => c.departmentId === form.departmentId).map(c => (
                                            <option className="text-slate-900 font-medium" key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Intake Year</label>
                                        <input name="startYear" type="number" value={form.startYear} onChange={handleChange} className="w-full bg-white/10 border-none rounded-2xl px-6 py-5 text-sm font-black text-white focus:ring-4 focus:ring-blue-500/20 transition-all outline-none" />
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Section</label>
                                        <select name="section" value={form.section} onChange={handleChange} className="w-full bg-white/10 border-none rounded-2xl px-6 py-5 text-sm font-black text-white focus:ring-4 focus:ring-blue-500/20 transition-all outline-none appearance-none">
                                            <option className="text-slate-900" value="">Select Section</option>
                                            {availableSections.map(s => (
                                                <option key={s.id} className="text-slate-900" value={s.name}>{s.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>
                )}

                <main className={`animate-in fade-in slide-in-from-right-8 duration-1000 ${mode === "single" ? "lg:col-span-8" : "lg:col-span-12"}`}>
                    {mode === "single" ? (
                        <SingleEnrollmentForm form={form} handleChange={handleChange} createStudent={createStudent} isSubmitting={isSubmitting} />
                    ) : (
                        <BulkEnrollmentForm bulkText={bulkText} setBulkText={setBulkText} handleBulkEnroll={handleBulkEnroll} isSubmitting={isSubmitting} progress={progress} downloadTemplate={downloadTemplate} />
                    )}
                </main>
            </div>
        </div>
    );
}


