"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import { auth } from "@/library/firebase";
import { getDepartments } from "@/services/department.service";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuUserPlus,
    LuUpload,
    LuFileSpreadsheet,
    LuActivity,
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
    LuTriangleAlert,
    LuCircleCheck
} from "react-icons/lu";

const cleanCell = (str) => {
    if (!str) return "";
    let s = str.trim();
    if (s.startsWith('"') && s.endsWith('"')) {
        s = s.substring(1, s.length - 1).trim();
    }
    return s;
};

const splitLine = (line, delim) => {
    if (!line) return [];
    if (delim === "\t" || delim === ";") {
        return line.split(delim);
    }
    // For comma delimiter, respect double-quoted fields
    const result = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === delim && !inQuotes) {
            result.push(current);
            current = "";
        } else {
            current += char;
        }
    }
    result.push(current);
    return result;
};

export default function CreateFacultyPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [mode, setMode] = useState("single"); // 'single' or 'bulk'
    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        phone: "",
        facultyId: "",
        departmentId: "",
        designation: "Assistant Professor",
        qualification: "",
    });

    const [bulkText, setBulkText] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [progress, setProgress] = useState({ current: 0, total: 0 });
    const [departments, setDepartments] = useState([]);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/");
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (!user) return;
        getDepartments(user.orgId).then(setDepartments);
    }, [user]);

    function handleChange(e) {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    }

    async function createFaculty() {
        if (!user) return;
        if (!form.departmentId) return Notiflix.Notify.warning("Please select an academic department");

        setIsSubmitting(true);
        try {
            const token = await auth.currentUser?.getIdToken();
            const res = await fetch("/api/users/create", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...form,
                    departmentId: form.department, // Save departmentId as well for compatibility
                    role: "FACULTY",
                    orgId: user.orgId
                })
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "Failed to create faculty account");
            }

            Notiflix.Notify.success("Faculty Account Created Successfully!");
            router.push("/admin/faculty/list");
        } catch (error) {
            Notiflix.Notify.failure("Creation Failure: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    const getBulkCount = () => {
        if (!bulkText.trim()) return 0;
        const allLines = bulkText.split("\n").map(l => l.trim()).filter(l => l);
        if (allLines.length === 0) return 0;
        
        const firstLine = allLines[0];
        const firstLineLower = firstLine.toLowerCase();
        const looksLikeHeader = 
            (firstLineLower.includes("name") || firstLineLower.includes("id")) &&
            (firstLineLower.includes("email") || firstLineLower.includes("dept") || firstLineLower.includes("role") || firstLineLower.includes("pass"));
        
        const count = looksLikeHeader ? allLines.length - 1 : allLines.length;
        return count >= 0 ? count : 0;
    };

    async function handleBulkEnroll() {
        if (!user) return;
        if (!bulkText.trim()) return Notiflix.Notify.warning("Registry data required for bulk creation");

        const allLines = bulkText.split("\n").map(l => l.trim()).filter(l => l);
        if (allLines.length === 0) return;

        // Detect primary delimiter based on frequency in first few lines
        let delimiter = ","; // Default fallback
        const sampleLines = allLines.slice(0, Math.min(5, allLines.length));
        let tabCount = 0;
        let commaCount = 0;
        let semiCount = 0;
        
        for (const line of sampleLines) {
            tabCount += (line.match(/\t/g) || []).length;
            commaCount += (line.match(/,/g) || []).length;
            semiCount += (line.match(/;/g) || []).length;
        }

        if (tabCount > 0 && tabCount >= commaCount && tabCount >= semiCount) {
            delimiter = "\t";
        } else if (semiCount > 0 && semiCount >= commaCount && semiCount >= tabCount) {
            delimiter = ";";
        } else if (commaCount > 0) {
            delimiter = ",";
        }

        // 1. Detect Header — only check the first line to avoid false positives
        const firstLine = allLines[0];
        const firstLineLower = firstLine.toLowerCase();
        const looksLikeHeader = 
            (firstLineLower.includes("name") || firstLineLower.includes("id")) &&
            (firstLineLower.includes("email") || firstLineLower.includes("dept") || firstLineLower.includes("role") || firstLineLower.includes("pass"));
        const headerLine = looksLikeHeader ? firstLine : null;

        let indices = {
            name: 0,
            facultyId: 1,
            email: 2,
            password: 3,
            department: 4,
            designation: 5,
            qualification: 6,
            phone: 7
        };

        if (headerLine) {
            const cols = splitLine(headerLine, delimiter).map(s => cleanCell(s).toLowerCase());
            const findIdx = (terms) => {
                for (const term of terms) {
                    const idx = cols.findIndex(c => c.includes(term));
                    if (idx !== -1) return idx;
                }
                return -1;
            };

            indices.name = findIdx(["name"]);
            indices.facultyId = findIdx(["id", "emp", "faculty"]);
            indices.email = findIdx(["email"]);
            indices.password = findIdx(["pass"]);
            indices.department = findIdx(["dept", "department"]);
            indices.designation = findIdx(["desig", "role"]);
            indices.qualification = findIdx(["qual", "degree"]);
            indices.phone = findIdx(["phone", "contact", "mobile"]);

            // Fallbacks
            if (indices.name === -1) indices.name = 0;
            if (indices.facultyId === -1) indices.facultyId = 1;
            if (indices.email === -1) indices.email = 2;
        }

        const rawLines = allLines.filter(l => l !== headerLine);
        const dataLines = [];
        let lineIdx = 0;
        
        while (lineIdx < rawLines.length) {
            const currentLine = rawLines[lineIdx];
            const currentCols = splitLine(currentLine, delimiter).map(cleanCell);
            
            // Excel Wrap Case 1: Name is wrapped (1 col) AND designation/dept is wrapped (second part in next line)
            if (
                currentCols.length === 1 && 
                lineIdx + 2 < rawLines.length &&
                splitLine(rawLines[lineIdx + 1], delimiter).length === 5 &&
                splitLine(rawLines[lineIdx + 2], delimiter).length === 3
            ) {
                const cols2 = splitLine(rawLines[lineIdx + 1], delimiter).map(cleanCell);
                const cols3 = splitLine(rawLines[lineIdx + 2], delimiter).map(cleanCell);
                
                const reconstructedRow = [
                    `${currentCols[0]} ${cols2[0]}`, // Name
                    cols2[1],                        // FacultyID
                    cols2[2],                        // Email
                    cols2[3],                        // Password
                    cols2[4],                        // Department
                    `${cols3[0]}`,                   // Designation
                    cols3[1],                        // Qualification
                    cols3[2]                         // Phone
                ].join(delimiter);
                
                dataLines.push(reconstructedRow);
                lineIdx += 3;
                continue;
            }
            
            dataLines.push(currentLine);
            lineIdx += 1;
        }

        setIsSubmitting(true);
        setProgress({ current: 0, total: dataLines.length });

        let successCount = 0;
        let errors = [];

        try {
            for (let i = 0; i < dataLines.length; i++) {
                const line = dataLines[i];
                const cols = splitLine(line, delimiter).map(cleanCell);
                if (cols.length < 2) continue;

                const normalize = (str) => str?.toString().toLowerCase().replace(/[^a-z0-9]/g, "") || "";

                let name = cols[indices.name];
                let facultyId = cols[indices.facultyId];
                let email = indices.email !== -1 && indices.email < cols.length ? cols[indices.email] : "";
                let password = indices.password !== -1 && indices.password < cols.length ? cols[indices.password] : "";
                let phone = indices.phone !== -1 && indices.phone < cols.length ? cols[indices.phone] : "";
                let qualification = indices.qualification !== -1 && indices.qualification < cols.length ? cols[indices.qualification] : "";
                let designation = indices.designation !== -1 && indices.designation < cols.length ? cols[indices.designation] : "Assistant Professor";

                let detectedDeptId = form.departmentId;

                // Dept Discovery
                if (!detectedDeptId && indices.department !== -1 && indices.department < cols.length && cols[indices.department]) {
                    const deptVal = normalize(cols[indices.department]);
                    const match = departments.find(d => normalize(d.name) === deptVal || normalize(d.name).includes(deptVal) || deptVal.includes(normalize(d.name)));
                    if (match) detectedDeptId = match.id;
                }

                if (!name || !facultyId) {
                    errors.push(`Line ${i + 1}: Missing Faculty ID or Name`);
                    continue;
                }

                if (!detectedDeptId) {
                    errors.push(`Line ${i + 1} (${name}): Department Mismatch ("${cols[indices.department] || ''}")`);
                    continue;
                }

                const facultyData = {
                    name,
                    facultyId,
                    email: email || `${facultyId.toLowerCase()}@institution.com`,
                    password: password || "Faculty@123",
                    phone: phone || "",
                    department: detectedDeptId,
                    departmentId: detectedDeptId, // Save departmentId as well for compatibility
                    designation: designation || "Assistant Professor",
                    qualification: qualification || "",
                    role: "FACULTY",
                    orgId: user.orgId
                };

                try {
                    const token = await auth.currentUser?.getIdToken();
                    const res = await fetch("/api/users/create", {
                        method: "POST",
                        headers: { 
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`
                        },
                        body: JSON.stringify(facultyData)
                    });

                    if (res.ok) {
                        successCount++;
                    } else {
                        const err = await res.json();
                        errors.push(`${name}: ${err.error || "Failed to create account"}`);
                    }
                } catch (err) {
                    errors.push(`${name}: Network error`);
                }

                setProgress(prev => ({ ...prev, current: i + 1 }));
            }

            if (errors.length > 0) {
                Notiflix.Report.info(
                    'Bulk Creation Summary',
                    `Processed ${successCount} accounts. ${errors.length} issues detected:<br><br>${errors.join('<br>')}`,
                    'Acknowledge',
                    () => {
                        if (successCount > 0) {
                            router.push("/admin/faculty/list");
                        }
                    }
                );
            } else {
                Notiflix.Notify.success(`Successfully created all ${successCount} faculty accounts!`);
                router.push("/admin/faculty/list");
            }
        } catch (error) {
            Notiflix.Notify.failure("Bulk Operation Failed: " + error.message);
        } finally {
            setIsSubmitting(false);
            setProgress({ current: 0, total: 0 });
        }
    }

    const downloadTemplate = () => {
        const headers = "Name, FacultyID, Email, Password, Department, Designation, Qualification, Phone";
        const sample = "Dr. Sarah Wilson, FAC001, sarah@institution.com, Faculty@123, Computer Science, Assistant Professor, Ph.D, 9876543210";
        const content = `${headers}\n${sample}`;
        const blob = new Blob([content], { type: "text/csv" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "faculty_registration_template.csv";
        a.click();
    };

    if (loading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-blue-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Loading faculty list...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-6xl pb-20 pt-6">
            <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
                <div>
                    <div className="flex items-center gap-4 mb-2">
                        <LuUserPlus className="h-10 w-10 text-blue-600" />
                        <h1 className="text-5xl font-black text-slate-900 tracking-tight">Faculty Accounts</h1>
                    </div>
                    <p className="text-slate-500 font-medium italic ml-14">Add new teaching staff to the institution</p>
                </div>
                <Link
                    href="/admin/faculty/list"
                    className="bg-white border border-slate-200 text-slate-600 px-6 py-3 rounded-xl text-[9px] font-black uppercase tracking-[0.2em] shadow-sm flex items-center gap-3 active:scale-95 hover:bg-slate-50 transition-all"
                >
                    <LuUsers className="h-4 w-4 text-blue-500" /> View All
                </Link>
            </header>

            {/* Mode Selector */}
            <div className="flex gap-1.5 mb-8 bg-slate-100 p-1.5 rounded-xl w-fit animate-in fade-in slide-in-from-left-4 duration-700">
                <button
                    onClick={() => setMode("single")}
                    className={`px-6 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 ${mode === "single" ? "bg-white text-blue-600 shadow-xl" : "text-slate-500 hover:text-slate-700"}`}
                >
                    <LuUserPlus className="h-3 w-3" /> Single Entry
                </button>
                <button
                    onClick={() => setMode("bulk")}
                    className={`px-6 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 ${mode === "bulk" ? "bg-white text-blue-600 shadow-xl" : "text-slate-500 hover:text-slate-700"}`}
                >
                    <LuFileSpreadsheet className="h-3 w-3" /> Bulk Intake
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {mode === "single" && (
                    <aside className="lg:col-span-4 animate-in fade-in slide-in-from-left-8 duration-1000">
                        <div className="bg-slate-900 p-10 rounded-[3rem] text-white shadow-2xl shadow-slate-200 overflow-hidden relative group">
                            <LuBuilding2 className="absolute -right-8 -top-8 h-32 w-32 text-blue-500 opacity-10 group-hover:rotate-12 transition-transform duration-700" />
                            <h2 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em] mb-8 pb-4 border-b border-white/5 flex items-center gap-2 relative z-10">
                                <LuBriefcase className="h-3 w-3" /> Professional Details
                            </h2>
                            <div className="space-y-8 relative z-10">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Institutional Department</label>
                                    <div className="relative">
                                        <select
                                            name="departmentId"
                                            onChange={handleChange}
                                            value={form.departmentId}
                                            className="w-full bg-white/10 border-none rounded-xl px-5 py-4 text-sm font-black text-white focus:ring-4 focus:ring-blue-500/20 transition-all outline-none appearance-none cursor-pointer"
                                        >
                                            <option className="text-slate-900" value="">Select Department</option>
                                            {departments.map(d => (
                                                <option className="text-slate-900 font-medium" key={d.id} value={d.id}>{d.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Current Designation</label>
                                    <div className="relative">
                                        <select
                                            name="designation"
                                            onChange={handleChange}
                                            value={form.designation}
                                            className="w-full bg-white/10 border-none rounded-xl px-5 py-4 text-sm font-black text-white focus:ring-4 focus:ring-blue-500/20 transition-all outline-none appearance-none cursor-pointer"
                                        >
                                            <option className="text-slate-900 font-medium">Assistant Professor</option>
                                            <option className="text-slate-900 font-medium">Associate Professor</option>
                                            <option className="text-slate-900 font-medium">Professor</option>
                                            <option className="text-slate-900 font-medium">Lecturer</option>
                                            <option className="text-slate-900 font-medium">HOD</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>
                )}

                <main className={`${mode === "single" ? 'lg:col-span-8 animate-in fade-in slide-in-from-right-8' : 'lg:col-span-12 max-w-4xl mx-auto w-full animate-in fade-in slide-in-from-bottom-8'} duration-1000`}>
                    {mode === "single" ? (
                        <div className="bg-white p-8 rounded-3xl shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50">
                            <h2 className="text-xl font-black text-slate-900 mb-8 flex items-center gap-3">
                                <span className="bg-blue-600 text-white h-8 w-8 rounded-xl flex items-center justify-center text-[10px] shadow-lg shadow-blue-100">01</span>
                                Personal Identity
                            </h2>
                            <div className="space-y-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Full Name</label>
                                        <div className="relative">
                                            <LuUserPlus className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                            <input name="name" placeholder="Dr. Sarah Wilson" onChange={handleChange} value={form.name} className="w-full bg-slate-50 border-none rounded-xl px-12 py-4 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Employee Identifier</label>
                                        <div className="relative">
                                            <LuFingerprint className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                            <input name="facultyId" placeholder="FAC-XXXX" onChange={handleChange} value={form.facultyId} className="w-full bg-slate-50 border-none rounded-xl px-12 py-4 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                                        </div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Academic Qualification</label>
                                        <div className="relative">
                                            <LuGraduationCap className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                            <input name="qualification" placeholder="Ph.D in CS" onChange={handleChange} value={form.qualification} className="w-full bg-slate-50 border-none rounded-xl px-12 py-4 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Contact Number</label>
                                        <div className="relative">
                                            <LuPhone className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                            <input name="phone" placeholder="+91 XXXXX XXXXX" onChange={handleChange} value={form.phone} className="w-full bg-slate-50 border-none rounded-xl px-12 py-4 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                                        </div>
                                    </div>
                                </div>

                                <h2 className="text-xl font-black text-slate-900 pt-8 mt-8 border-t border-slate-50 flex items-center gap-3">
                                    <span className="bg-slate-200 text-slate-600 h-8 w-8 rounded-xl flex items-center justify-center text-[10px] shadow-sm">02</span>
                                    Cloud Credentials
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Institutional Email</label>
                                        <div className="relative">
                                            <LuMail className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                            <input name="email" placeholder="sarah@institution.com" onChange={handleChange} value={form.email} className="w-full bg-slate-50 border-none rounded-xl px-12 py-4 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2">Access Key</label>
                                        <div className="relative">
                                            <LuLock className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500/30" />
                                            <input name="password" type="password" placeholder="••••••••" onChange={handleChange} value={form.password} className="w-full bg-slate-50 border-none rounded-xl px-12 py-4 text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none" />
                                        </div>
                                    </div>
                                </div>

                                <button
                                    onClick={createFaculty}
                                    disabled={isSubmitting}
                                    className="w-full mt-10 bg-slate-900 hover:bg-black text-white py-6 rounded-2xl font-black uppercase tracking-[0.3em] text-[10px] transition-all shadow-xl shadow-slate-200 disabled:opacity-20 flex items-center justify-center gap-4 group hover:-translate-y-1 active:scale-95"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <LuActivity className="h-4 w-4 animate-spin" /> Saving...
                                        </>
                                    ) : (
                                        <>
                                            <LuCircleCheck className="h-5 w-5 text-blue-400 group-hover:scale-125 transition-transform" /> Confirm Creation
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white p-12 rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] border border-slate-100/50">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                                <div>
                                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Bulk Intake</h2>
                                    <p className="text-slate-400 text-xs font-black uppercase tracking-widest mt-1">Create institutional records via CSV</p>
                                </div>
                                <div className="flex gap-4">
                                    <button
                                        onClick={downloadTemplate}
                                        className="bg-white border border-slate-200 text-slate-600 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-sm flex items-center gap-2 active:scale-95 hover:bg-slate-50 transition-all"
                                    >
                                        <LuDownload className="h-4 w-4" /> Template
                                    </button>
                                    <label className="cursor-pointer bg-slate-900 text-white px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-black transition-all shadow-xl shadow-slate-200 active:scale-95 flex items-center gap-2">
                                        <LuUpload className="h-4 w-4 text-blue-400" /> Intake File
                                        <input
                                            type="file"
                                            accept=".csv,.txt"
                                            className="hidden"
                                            onChange={(e) => {
                                                const file = e.target.files[0];
                                                if (file) {
                                                    const reader = new FileReader();
                                                    reader.onload = (event) => setBulkText(event.target.result);
                                                    reader.readAsText(file);
                                                }
                                            }}
                                        />
                                    </label>
                                </div>
                            </div>

                            <div className="space-y-10">
                                <div className="relative group">
                                    <textarea
                                        value={bulkText}
                                        onChange={(e) => setBulkText(e.target.value)}
                                        placeholder="Name, FacultyID, Email, Password, Department, Designation..."
                                        className="w-full h-80 bg-slate-50 border-none rounded-[2.5rem] px-10 py-8 text-sm font-mono font-bold text-slate-700 focus:ring-4 focus:ring-blue-500/5 transition-all outline-none resize-none"
                                    />
                                    <div className="absolute right-8 bottom-8 h-12 w-12 bg-white rounded-2xl flex items-center justify-center text-blue-600 shadow-xl opacity-0 group-focus-within:opacity-100 transition-opacity">
                                        <LuFileSpreadsheet className="h-6 w-6" />
                                    </div>
                                </div>

                                <div className="bg-blue-50 p-8 rounded-[2.5rem] border border-blue-100/50">
                                    <div className="flex justify-between items-center mb-6">
                                        <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.3em] flex items-center gap-2">
                                            <LuTriangleAlert className="h-4 w-4" /> System Rules
                                        </h4>
                                        {progress.total > 0 && (
                                            <span className="text-[10px] font-black text-white bg-blue-600 px-4 py-1.5 rounded-full animate-pulse shadow-lg shadow-blue-100">
                                                In Progress: {progress.current} / {progress.total}
                                            </span>
                                        )}
                                    </div>
                                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[10px] text-blue-800/70 font-black uppercase tracking-widest">
                                        <li className="flex items-center gap-3"><LuCircleCheck className="h-4 w-4 text-blue-500" /> Optional Credentials</li>
                                        <li className="flex items-center gap-3"><LuCircleCheck className="h-4 w-4 text-blue-500" /> Header Detection Enabled</li>
                                        <li className="flex items-center gap-3"><LuCircleCheck className="h-4 w-4 text-blue-500" /> Default Pass: Faculty@123</li>
                                        <li className="flex items-center gap-3"><LuCircleCheck className="h-4 w-4 text-blue-500" /> Institutional Formatting</li>
                                    </ul>
                                </div>

                                <button
                                    onClick={handleBulkEnroll}
                                    disabled={isSubmitting}
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-8 rounded-[2.5rem] font-black uppercase tracking-[0.5em] text-[10px] transition-all shadow-2xl shadow-blue-100 disabled:opacity-20 flex items-center justify-center gap-6 group hover:-translate-y-1 active:scale-95"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <LuActivity className="h-5 w-5 animate-spin" /> {progress.current} / {progress.total} Creating...
                                        </>
                                    ) : (
                                        <>
                                            <LuUpload className="h-5 w-5 text-white group-hover:scale-125 transition-transform" /> Create {getBulkCount()} Faculty Members
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
