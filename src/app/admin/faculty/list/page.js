"use client";
import { memo, useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { getDepartments } from "@/services/department.service";
import { deleteFaculty } from "@/services/faculty.service";
import { useAuth } from "@/providers/authProvider";
import { usePagination } from "@/hooks/usePagination";
import { useDebounce } from "@/hooks/useDebounce";
import {
       LuUserPlus,
    LuSearch,
    LuHouse,
    LuUser,
    LuFingerprint,
    LuBriefcase,
    LuLock,
    LuPencil,
    LuTrash2,
    LuGraduationCap,
    LuPhone,
    LuShieldCheck,
    LuMail,
    LuActivity,
    LuUsers,
    LuChevronDown,
    LuBuilding2,
    LuTrophy,
    LuContact,
    LuChevronRight 
} from "react-icons/lu";

import Link from "next/link";
import { TableSkeleton } from "@/components/ui/Skeleton";
import Notiflix from "notiflix";
// Memoized Row Component for High Performance (Issue 21)
const FacultyRow = memo(({ faculty, departments, onEdit, onDelete, isDeleting, isSelected, onSelect }) => {
    const targetDept = departments.find(d => d.id === (faculty.departmentId || faculty.department));

    return (
        <tr className={`transition-all duration-500 group ${isSelected ? 'bg-indigo-50/50' : 'hover:bg-indigo-50/30'}`}>
            <td className="px-4 py-4 w-10">
                <input 
                    type="checkbox" 
                    checked={isSelected}
                    onChange={() => onSelect(faculty.id)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
            </td>
            <td className="px-2 py-4">
                <div className="flex items-center gap-4">
                    <div className="h-12 w-12 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white rounded-2xl flex items-center justify-center font-black text-xl shadow-xl shadow-indigo-100 group-hover:scale-110 group-hover:rotate-3 group-hover:from-purple-600 group-hover:to-pink-600 transition-all duration-700">
                        {faculty.name?.charAt(0) || "?"}
                    </div>
                    <div>
                        <h4 className="font-black text-slate-900 text-base tracking-tight group-hover:text-indigo-600 transition-colors">{faculty.name}</h4>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[9px] font-black text-indigo-600 uppercase tracking-[0.2em] bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100/50">
                                <LuGraduationCap className="inline h-2 w-2 mr-1" /> {faculty.qualification || "Ph.D"}
                            </span>
                        </div>
                    </div>
                </div>
            </td>
            <td className="px-2 py-4">
                <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-black text-slate-700 font-mono bg-slate-100 px-3 py-1 rounded-xl border border-slate-200/50 group-hover:bg-white group-hover:shadow-lg group-hover:shadow-slate-100 transition-all tracking-[0.1em] w-fit italic">{faculty.facultyId}</span>
                </div>
            </td>
            <td className="px-2 py-4">
                <div className="flex flex-col">
                    <span className="text-sm font-black text-slate-800 tracking-tight leading-tight">{targetDept?.name || faculty.departmentName || "General Staff"}</span>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] mt-1">{faculty.designation}</span>
                </div>
            </td>
            <td className="px-6 py-4">
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                        <LuMail className="h-2.5 w-2.5 text-indigo-400" />
                        <span className="text-xs font-bold text-slate-600 tracking-tight">{faculty.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <LuPhone className="h-2.5 w-2.5 text-slate-300" />
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{faculty.phone || "No Contact"}</span>
                    </div>
                </div>
            </td>
            <td className="px-6 py-4 text-right">
                <div className="flex justify-end items-center gap-2 transition-all duration-500">
                    <Link
                        href={`/admin/faculty/${faculty.id}`}
                        className="h-10 w-10 bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-100 rounded-xl transition-all active:scale-90"
                        title="Edit Profile"
                    >
                        <LuPencil className="h-5 w-5" />
                    </Link>
                    <button
                        onClick={() => onDelete(faculty.id)}
                        disabled={isDeleting}
                        className="h-10 w-10 bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 hover:bg-rose-500 hover:text-white hover:shadow-xl hover:shadow-rose-200 rounded-xl transition-all active:scale-90"
                        title="Terminate Access"
                    >
                        <LuTrash2 className="h-5 w-5" />
                    </button>
                </div>
            </td>
        </tr>
    );
});
FacultyRow.displayName = "FacultyRow";

export default function FacultyListPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const observerTarget = useRef(null);
    
    // Static Context
    const [departments, setDepartments] = useState([]);
    const [isDeleting, setIsDeleting] = useState(false);
    const [selectedIds, setSelectedIds] = useState(new Set());

    // Filter States
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebounce(searchQuery, 400);
    const [selectedDept, setSelectedDept] = useState("");

    // Dynamic Filters for Server-Side Pagination
    const serverFilters = useMemo(() => {
        const f = [{ field: "role", op: "==", value: "FACULTY" }];
        if (selectedDept) f.push({ field: "departmentId", op: "==", value: selectedDept });
        return f;
    }, [selectedDept]);

    // Pagination Logic (Server-Side Filtered)
    const { data: faculty, loading: isLoading, hasMore, loadMore } = usePagination(
        "users", 
        user?.orgId, 
        20, 
        serverFilters
    );

    useEffect(() => {
        if (!user) return;
        getDepartments(user.orgId).then(setDepartments);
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

    const filteredFaculty = useMemo(() => {
        return faculty.filter(f => {
            if (f.isDeleted === true) return false;
            const matchesSearch = !debouncedSearch || 
                f.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
                f.facultyId?.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
                f.email?.toLowerCase().includes(debouncedSearch.toLowerCase());

            return matchesSearch;
        });
    }, [faculty, debouncedSearch]);

    async function handleDelete(id) {
        Notiflix.Confirm.show(
            'Confirm Staff Removal',
            'Are you sure you want to remove this faculty member? Access to the institutional portal will be removed immediately.',
            'Remove Access',
            'Cancel',
            async () => {
                setIsDeleting(true);
                try {
                    await deleteFaculty(id);
                    Notiflix.Notify.success("Faculty removed from faculty list");
                    setSelectedIds(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(id);
                        return newSet;
                    });
                    loadMore(true); // Refresh
                } catch (error) {
                    Notiflix.Notify.failure("Error removing faculty: " + error.message);
                } finally {
                    setIsDeleting(false);
                }
            }
        );
    }

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedIds(new Set(filteredFaculty.map(f => f.id)));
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
            `Are you sure you want to remove ${selectedIds.size} selected faculty members?`,
            'Yes, Remove All',
            'Cancel',
            async () => {
                setIsDeleting(true);
                try {
                    await Promise.all(Array.from(selectedIds).map(id => deleteFaculty(id)));
                    Notiflix.Notify.success(`${selectedIds.size} records removed successfully`);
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
            <LuActivity className="h-10 w-10 text-indigo-600 animate-spin" />
            <p className="font-black text-slate-500 uppercase tracking-[0.3em] text-[10px] animate-pulse">Loading faculty list...</p>
        </div>
    );
    if (!user) return null;

    return (
        <div className="container max-w-[90rem] mx-auto px-6 py-4 pb-20">
            <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-in fade-in slide-in-from-top-6 duration-1000">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <div className="bg-indigo-600 h-8 w-8 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
                            <LuUsers className="h-4 w-4 text-white" />
                        </div>
                        <h1 className="text-6xl font-black text-slate-900 tracking-tighter">Faculty List</h1>
                    </div>
                    <p className="text-slate-500 font-bold italic ml-11 text-[11px] opacity-70">Manage institutional teaching faculty and professional staff records</p>
                </div>
                <Link href="/admin/faculty" className="bg-slate-900 text-white px-10 py-6 rounded-[2rem] text-[10px] font-black uppercase tracking-[0.4em] hover:bg-black transition-all shadow-2xl shadow-slate-300 flex items-center gap-4 active:scale-95 group">
                    <LuUserPlus className="h-4 w-4 text-indigo-400 group-hover:scale-125 transition-transform" /> Create New Faculty
                </Link>
            </header>

            {/* Advanced Discovery Filters */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-6 bg-white p-6 rounded-3xl shadow-[0_40px_100px_rgba(0,0,0,0.03)] border border-slate-100/50 animate-in fade-in slide-in-from-bottom-6 duration-700">
                <div className="lg:col-span-5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4 block ml-3 flex items-center gap-3">
                        <LuSearch className="h-3 w-3 text-indigo-500" /> Search Faculty List
                    </label>
                    <div className="relative group">
                        <input
                            type="text"
                            placeholder="Name, ID or Email..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-slate-50/50 border-none rounded-xl px-5 py-3 text-sm font-black text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all placeholder:text-slate-300"
                        />
                        <div className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-200 group-focus-within:text-indigo-500 transition-colors">
                            <LuFingerprint className="h-4 w-4" />
                        </div>
                    </div>
                </div>
                <div className="lg:col-span-4">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2 block ml-2 flex items-center gap-2">
                        <LuHouse className="h-3 w-3 text-indigo-500" /> Department
                    </label>
                    <div className="relative group">
                        <select
                            value={selectedDept}
                            onChange={(e) => setSelectedDept(e.target.value)}
                            className="w-full bg-slate-50/50 border-none rounded-xl px-5 py-3 text-sm font-black text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all appearance-none cursor-pointer"
                        >
                            <option value="">All Departments</option>
                            {departments.map(d => (
                                <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                        </select>
                        <LuChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-hover:text-indigo-500 pointer-events-none transition-colors" />
                    </div>
                </div>
                <div className="lg:col-span-3 flex items-end">
                    <div className="bg-slate-900 text-white w-full py-3 px-5 rounded-xl flex justify-between items-center shadow-xl shadow-slate-200">
                        <div className="flex flex-col">
                            <span className="text-[8px] font-black uppercase tracking-[0.3em] opacity-40 leading-none mb-1">Total Faculty</span>
                            <span className="font-black text-3xl tracking-tighter leading-none">{filteredFaculty.length}</span>
                        </div>
                        <LuShieldCheck className="h-4 w-4 text-indigo-400 opacity-50" />
                    </div>
                </div>
            </div>

            {/* Bulk Actions */}
            {selectedIds.size > 0 && (
                <div className="mb-4 bg-indigo-50 border border-indigo-100 p-3 rounded-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4">
                    <span className="text-sm font-black text-indigo-800 ml-2">{selectedIds.size} faculty member(s) selected</span>
                    <button 
                        onClick={handleBulkDelete}
                        disabled={isDeleting}
                        className="bg-rose-500 hover:bg-rose-600 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all shadow-lg shadow-rose-200 disabled:opacity-50"
                    >
                        <LuTrash2 className="h-4 w-4" /> Delete Selected
                    </button>
                </div>
            )}

            {/* Registry Grid */}
            <div className="bg-white rounded-[2.5rem] shadow-[0_60px_120px_rgba(0,0,0,0.03)] overflow-hidden border border-slate-100/50 animate-in fade-in slide-in-from-bottom-12 duration-1000">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/30">
                                <th className="px-4 py-3 w-10 border-b border-slate-50">
                                    <input 
                                        type="checkbox" 
                                        checked={filteredFaculty.length > 0 && selectedIds.size === filteredFaculty.length}
                                        onChange={handleSelectAll}
                                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                    />
                                </th>
                                <th className="px-4 py-3 text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] border-b border-slate-50">
                                    <div className="flex items-center gap-2"><LuUser className="h-3.5 w-3.5 text-indigo-500" /> Faculty Member</div>
                                </th>
                                <th className="px-4 py-3 text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] border-b border-slate-50">
                                    <div className="flex items-center gap-2"><LuFingerprint className="h-3.5 w-3.5 text-indigo-500" /> Professional ID</div>
                                </th>
                                 <th className="px-4 py-3 text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] border-b border-slate-50">
                                    <div className="flex items-center gap-2"><LuBuilding2 className="h-3.5 w-3.5 text-indigo-500" /> Assignment</div>
                                </th>
                                <th className="px-12 py-10 text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] border-b border-slate-50">
                                    <div className="flex items-center gap-3"><LuContact className="h-4 w-4 text-indigo-500" /> Contact</div>
                                </th>
                                <th className="px-4 py-3 text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] border-b border-slate-50 text-right pr-6">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filteredFaculty.map((f) => (
                                <FacultyRow 
                                    key={f.id} 
                                    faculty={f} 
                                    departments={departments} 
                                    onDelete={handleDelete}
                                    isDeleting={isDeleting}
                                    isSelected={selectedIds.has(f.id)}
                                    onSelect={handleSelect}
                                />
                            ))}
                            {isLoading && (
                                <tr>
                                    <td colSpan="5" className="px-6 py-4">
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
