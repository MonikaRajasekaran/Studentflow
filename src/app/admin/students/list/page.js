"use client";

import { useState, useEffect, useMemo, memo, useRef } from "react";
import { deleteStudent } from "@/services/student.service";
import { getClasses } from "@/services/class.service";
import { getDepartments } from "@/services/department.service";
import { getBatches } from "@/services/batch.service";
import { getAcademicSettings } from "@/services/settings.service";
import { useAuth } from "@/providers/authProvider";
import { usePagination } from "@/hooks/usePagination";
import { useDebounce } from "@/hooks/useDebounce";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notiflix from "notiflix";
import {
    LuUserPlus,
    LuSearch,
    LuHouse,
    LuLayoutGrid,
    LuUser,
    LuFingerprint,
    LuMapPin,
    LuPhone,
    LuPencil,
    LuTrash2,
    LuChevronDown,
    LuSchool,
    LuDatabase,
    LuActivity,
    LuMail,
    LuChevronRight
} from "react-icons/lu";

// Sub-component for individual rows to ensure virtualization-like performance (Issue 21)
const StudentRow = memo(({ student, classMap, deptMap, batchMap, academicSettings, onEdit, onDelete, isDeleting, isSelected, onSelect }) => {
    const targetClass = classMap.get(student.classId);
    const targetDept = deptMap.get(student.departmentId);
    const targetBatch = batchMap.get(student.batchId);

    // Display literal values from the Student Collection (New Global Architecture)
    let dynamicInfo = null;
    if (student.currentYear && student.currentSemester) {
        dynamicInfo = `YEAR ${student.currentYear} • SEM ${student.currentSemester}`;
    } else if (student.status === "completed") {
        dynamicInfo = "GRADUATED";
    }

    const courseName = targetClass?.courseName || student.courseName || targetClass?.name?.split(' -')[0] || "Program";
    const deptName = targetDept?.name || student.departmentName || "General Division";
    const sectionName = targetClass?.section || student.section || "A";

    return (
        <tr className={`transition-all duration-500 group ${isSelected ? 'bg-blue-50/50' : 'hover:bg-blue-50/30'}`}>
            <td className="px-4 py-4 w-10">
                <input 
                    type="checkbox" 
                    checked={isSelected}
                    onChange={() => onSelect(student.id)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
            </td>
            <td className="px-2 py-4">
                <div className="flex items-center gap-4">
                    <div className="h-12 w-12 bg-gradient-to-br from-slate-800 to-slate-900 text-white rounded-2xl flex items-center justify-center font-black text-xl shadow-xl shadow-slate-200 group-hover:scale-110 group-hover:rotate-3 group-hover:from-blue-600 group-hover:to-indigo-700 transition-all duration-700">
                        {student.name?.charAt(0) || "?"}
                    </div>
                    <div>
                        <h4 className="font-black text-slate-900 text-base tracking-tight group-hover:text-blue-600 transition-colors">{student.name}</h4>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[9px] font-black text-blue-600 uppercase tracking-[0.2em] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100/50">Roll: {student.rollNo}</span>
                        </div>
                    </div>
                </div>
            </td>
            <td className="px-2 py-4">
                <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-black text-slate-700 font-mono bg-slate-100 px-3 py-1 rounded-xl border border-slate-200/50 group-hover:bg-white group-hover:shadow-lg group-hover:shadow-slate-100 transition-all tracking-[0.1em] w-fit italic">{student.studentId}</span>
                </div>
            </td>
            <td className="px-2 py-4">
                <div className="flex flex-col">
                    <span className="text-sm font-black text-slate-800 tracking-tight leading-tight">
                        {courseName} - {deptName.toUpperCase()}
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] font-black text-blue-600 uppercase tracking-[0.2em] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100/50">
                            {dynamicInfo} (Sec {sectionName})
                        </span>
                    </div>
                </div>
            </td>
            <td className="px-2 py-4">
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                        <LuMail className="h-2.5 w-2.5 text-blue-400" />
                        <span className="text-xs font-bold text-slate-600 tracking-tight">{student.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <LuPhone className="h-2.5 w-2.5 text-slate-300" />
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{student.phone || student.parentPhone || "No Contact"}</span>
                    </div>
                </div>
            </td>
            <td className="px-6 py-4 text-right">
                <div className="flex justify-end items-center gap-2 transition-all duration-500">
                    <Link
                        href={`/admin/students/${student.id}`}
                        className="h-10 w-10 bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-blue-600 hover:border-blue-100 hover:shadow-xl hover:shadow-blue-100 rounded-xl transition-all active:scale-90"
                        title="Edit Registry"
                    >
                        <LuPencil className="h-5 w-5" />
                    </Link>
                    <button
                        onClick={() => onDelete(student.id)}
                        disabled={isDeleting}
                        className="h-10 w-10 bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 hover:bg-rose-500 hover:text-white hover:shadow-xl hover:shadow-rose-200 rounded-xl transition-all active:scale-90"
                        title="Terminate Enrollment"
                    >
                        <LuTrash2 className="h-5 w-5" />
                    </button>
                </div>
            </td>
        </tr>
    );
});
StudentRow.displayName = "StudentRow";

export default function StudentsListPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const observerTarget = useRef(null);
    
    // Static Context
    const [classes, setClasses] = useState([]);
    const [batches, setBatches] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [academicSettings, setAcademicSettings] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Selection State
    const [selectedIds, setSelectedIds] = useState(new Set());

    // Filter States
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebounce(searchQuery, 400);
    const [selectedDept, setSelectedDept] = useState("");
    const [selectedClass, setSelectedClass] = useState("");

    // O(1) Lookup Maps (Fix Issue 20)
    const classMap = useMemo(() => new Map(classes.map(c => [c.id, c])), [classes]);
    const deptMap = useMemo(() => new Map(departments.map(d => [d.id, d])), [departments]);
    const batchMap = useMemo(() => new Map(batches.map(b => [b.id, b])), [batches]);

    // Dynamic Filters for Server-Side Pagination
    const serverFilters = useMemo(() => {
        const f = [{ field: "role", op: "==", value: "STUDENT" }];
        if (selectedDept) f.push({ field: "departmentId", op: "==", value: selectedDept });
        if (selectedClass) f.push({ field: "classId", op: "==", value: selectedClass });
        return f;
    }, [selectedDept, selectedClass]);

    // Pagination Logic (Server-Side Filtered)
    const { data: students, loading: isLoading, hasMore, loadMore } = usePagination(
        "users", 
        user?.orgId, 
        20, 
        serverFilters
    );

    useEffect(() => {
        if (!user) return;
        Promise.all([
            getClasses(user.orgId),
            getDepartments(user.orgId),
            getBatches(user.orgId),
            getAcademicSettings(user.orgId)
        ]).then(([cls, dept, bat, acad]) => {
            setClasses(cls);
            setDepartments(dept);
            setBatches(bat);
            setAcademicSettings(acad);
        });
    }, [user]);

    // Reset pagination when filters change (Issue 16)
    useEffect(() => {
        if (user) loadMore(true);
    }, [user, serverFilters, loadMore]);

    // Infinite Scroll Observer (Issue 4)
    useEffect(() => {
        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting && hasMore && !isLoading) {
                    loadMore();
                }
            },
            { threshold: 0.1 }
        );

        if (observerTarget.current) observer.observe(observerTarget.current);
        return () => observer.disconnect();
    }, [hasMore, isLoading, loadMore]);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/");
        }
    }, [user, authLoading, router]);

    const filteredStudents = useMemo(() => {
        return students.filter(s => {
            if (s.isDeleted === true) return false;
            const matchesSearch = !debouncedSearch || 
                s.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
                s.studentId?.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
                s.rollNo?.toString().includes(debouncedSearch);

            return matchesSearch;
        });
    }, [students, debouncedSearch]);

    async function handleDelete(id) {
        Notiflix.Confirm.show(
            'Confirm Deletion',
            'Are you sure you want to remove this student? This action will archive their record.',
            'Yes, Archive',
            'Cancel',
            async () => {
                setIsDeleting(true);
                try {
                    await deleteStudent(id);
                    Notiflix.Notify.success("Student record archived successfully");
                    setSelectedIds(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(id);
                        return newSet;
                    });
                    loadMore(true); 
                } catch (error) {
                    Notiflix.Notify.failure("Error: " + error.message);
                } finally {
                    setIsDeleting(false);
                }
            }
        );
    }

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedIds(new Set(filteredStudents.map(s => s.id)));
        } else {
            setSelectedIds(new Set());
        }
    };

    const handleSelect = (id) => {
        const newSet = new Set(selectedIds);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setSelectedIds(newSet);
    };

    const handleBulkDelete = async () => {
        Notiflix.Confirm.show(
            'Confirm Bulk Deletion',
            `Are you sure you want to archive ${selectedIds.size} selected students?`,
            'Yes, Archive All',
            'Cancel',
            async () => {
                setIsDeleting(true);
                try {
                    await Promise.all(Array.from(selectedIds).map(id => deleteStudent(id)));
                    Notiflix.Notify.success(`${selectedIds.size} records archived successfully`);
                    setSelectedIds(new Set());
                    loadMore(true); 
                } catch (error) {
                    Notiflix.Notify.failure("Error: " + error.message);
                } finally {
                    setIsDeleting(false);
                }
            }
        );
    };

    if (authLoading) return (
        <div className="p-40 text-center flex flex-col items-center gap-6">
            <LuActivity className="h-10 w-10 text-blue-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Loading student records...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-[90rem] mx-auto px-6 py-4 pb-20">
            <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <div className="bg-blue-600 h-8 w-8 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
                            <LuSchool className="h-4 w-4 text-white" />
                        </div>
                        <h1 className="text-3xl font-black text-slate-900 tracking-tighter">Student Registry</h1>
                    </div>
                    <p className="text-slate-500 font-bold italic ml-11 text-[11px] opacity-70">Manage institutional enrollment across divisions</p>
                </div>
                <Link href="/admin/students" className="bg-slate-900 text-white px-6 py-3 rounded-xl text-[9px] font-black uppercase tracking-[0.3em] hover:bg-black transition-all shadow-xl flex items-center gap-3 active:scale-95 group">
                    <LuUserPlus className="h-4 w-4 text-blue-400 group-hover:scale-125 transition-transform" /> Enroll New
                </Link>
            </header>

            {/* Filters */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-6 bg-white p-6 rounded-3xl shadow-[0_40px_100px_rgba(0,0,0,0.03)] border border-slate-100/50">
                <div className="lg:col-span-4">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2 block ml-2 flex items-center gap-2">
                        <LuSearch className="h-3 w-3 text-blue-500" /> Search Directory
                    </label>
                    <input
                        type="text"
                        placeholder="Name, ID or Roll No..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-slate-50/50 border-none rounded-xl px-5 py-3 text-sm font-black text-slate-800 outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                    />
                </div>
                <div className="lg:col-span-3">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2 block ml-2 flex items-center gap-2">
                        <LuHouse className="h-3 w-3 text-blue-500" /> Department
                    </label>
                    <div className="relative group">
                        <select
                            value={selectedDept}
                            onChange={(e) => { setSelectedDept(e.target.value); setSelectedClass(""); }}
                            className="w-full bg-slate-50/50 border-none rounded-xl px-5 py-3 text-sm font-black text-slate-800 appearance-none cursor-pointer outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                        >
                            <option value="">All Departments</option>
                            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                        <LuChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-hover:text-blue-500 pointer-events-none transition-colors" />
                    </div>
                </div>
                <div className="lg:col-span-3">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2 block ml-2 flex items-center gap-2">
                        <LuLayoutGrid className="h-3 w-3 text-blue-500" /> Academic Class
                    </label>
                    <div className="relative group">
                        <select
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                            disabled={!selectedDept}
                            className="w-full bg-slate-50/50 border-none rounded-xl px-5 py-3 text-sm font-black text-slate-800 appearance-none cursor-pointer disabled:opacity-20 outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                        >
                            <option value="">All Classes</option>
                            {classes.filter(c => {
                                if (!selectedDept) return true;
                                const dId = c.departmentId || batches.find(b => b.id === c.batchId)?.departmentId;
                                return dId === selectedDept;
                            }).map(c => {
                                const batch = batches.find(b => b.id === c.batchId);
                                const dept = departments.find(d => d.id === (c.departmentId || batch?.departmentId));
                                const courseStr = c.courseName || c.name?.split(' -')[0] || "Program";
                                // const deptStr = (dept?.name || "General Division").toUpperCase();
                                const yearStr = c.year || Math.ceil((c.semester || 1) / 2);
                                const semStr = c.semester || 1;
                                const secStr = c.section || "A";
                                return (
                                    <option key={c.id} value={c.id}>
                                        {`${courseStr} - YEAR ${yearStr} • SEM ${semStr} (Sec ${secStr})`}
                                    </option>
                                );
                            })}
                        </select>
                        <LuChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-hover:text-blue-500 pointer-events-none transition-colors" />
                    </div>
                </div>
                <div className="lg:col-span-2 flex items-end">
                    <div className="bg-slate-900 text-white w-full py-3 px-5 rounded-xl flex justify-between items-center shadow-xl">
                        <div className="flex flex-col">
                            <span className="text-[7px] font-black uppercase tracking-[0.3em] opacity-40 mb-0.5">In Cache</span>
                            <span className="font-black text-xl tracking-tighter leading-none">{filteredStudents.length}</span>
                        </div>
                        <LuDatabase className="h-4 w-4 text-blue-400 opacity-50" />
                    </div>
                </div>
            </div>

            {/* Bulk Actions */}
            {selectedIds.size > 0 && (
                <div className="mb-4 bg-blue-50 border border-blue-100 p-3 rounded-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4">
                    <span className="text-sm font-black text-blue-800 ml-2">{selectedIds.size} student(s) selected</span>
                    <button 
                        onClick={handleBulkDelete}
                        disabled={isDeleting}
                        className="bg-rose-500 hover:bg-rose-600 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all shadow-lg shadow-rose-200 disabled:opacity-50"
                    >
                        <LuTrash2 className="h-4 w-4" /> Delete Selected
                    </button>
                </div>
            )}

            {/* Registry Table */}
            <div className="bg-white rounded-[2.5rem] shadow-[0_60px_120px_rgba(0,0,0,0.03)] overflow-hidden border border-slate-100/50">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/30">
                                <th className="px-4 py-4 w-10 border-b">
                                    <input 
                                        type="checkbox" 
                                        checked={filteredStudents.length > 0 && selectedIds.size === filteredStudents.length}
                                        onChange={handleSelectAll}
                                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                    />
                                </th>
                                <th className="px-2 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] border-b">Student Profile</th>
                                <th className="px-2 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] border-b">Identity</th>
                                <th className="px-2 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] border-b">Placement</th>
                                <th className="px-2 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] border-b">Connectivity</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] border-b text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filteredStudents.map(s => (
                                <StudentRow 
                                    key={s.id} 
                                    student={s} 
                                    classMap={classMap} 
                                    deptMap={deptMap} 
                                    batchMap={batchMap}
                                    academicSettings={academicSettings}
                                    onDelete={handleDelete}
                                    isDeleting={isDeleting}
                                    isSelected={selectedIds.has(s.id)}
                                    onSelect={handleSelect}
                                />
                            ))}
                            {isLoading && (
                                <tr>
                                    <td colSpan="6" className="px-6 py-4">
                                        <TableSkeleton rows={3} />
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Infinite Scroll Trigger */}
                <div ref={observerTarget} className="h-10 w-full flex items-center justify-center">
                    {hasMore && !isLoading && (
                        <LuChevronRight className="h-6 w-6 text-slate-200 animate-bounce rotate-90" />
                    )}
                </div>
            </div>
        </div>
    );
}

