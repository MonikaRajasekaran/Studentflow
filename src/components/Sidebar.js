"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/providers/authProvider";
import {
    LuLayers,
    LuBookOpen,
    LuBook,
    LuUsers,
    LuGraduationCap,
    LuCalendarDays,
    LuLink,
    LuLogOut,
    LuClipboardCheck,
    LuActivity,
    LuSettings,
    LuShieldCheck,
    LuLayoutList,
    LuUser,
    LuBuilding2,
    LuLayoutGrid
} from "react-icons/lu";

export default function Sidebar() {
    const { user, logout } = useAuth();
    const pathname = usePathname();

    const roleMenus = {
        admin: [
            { name: "Dashboard", href: "/admin/dashboard", icon: <LuLayoutList /> },
            { name: "Departments", href: "/admin/departments/list", icon: <LuBuilding2 /> },
            { name: "Programs", href: "/admin/courses/list", icon: <LuBook /> },
            { name: "Sections", href: "/admin/sections/list", icon: <LuLayers /> },
            { name: "Batches", href: "/admin/batches", icon: <LuGraduationCap /> },
            { name: "Classes", href: "/admin/classes/list", icon: <LuLayoutGrid /> },
            { name: "Subjects", href: "/admin/subjects/list", icon: <LuBookOpen /> },
            { name: "Faculty", href: "/admin/faculty/list", icon: <LuUsers /> },
            { name: "Students", href: "/admin/students/list", icon: <LuUsers /> },
            { name: "Mapping", href: "/admin/mapping/list", icon: <LuLink /> },
            { name: "Timetable", href: "/admin/timetable", icon: <LuCalendarDays /> },
            { name: "Promotion", href: "/admin/settings/academic", icon: <LuActivity /> },
            { name: "Settings", href: "/admin/settings/timetable", icon: <LuSettings /> },
        ],
        faculty: [
            { name: "Dashboard", href: "/faculty", icon: <LuLayoutList /> },
            { name: "Mark Attendance", href: "/faculty/attendance", icon: <LuClipboardCheck /> },
            { name: "Internal Marks", href: "/faculty/marks", icon: <LuActivity /> },
        ],
        student: [
            { name: "Dashboard", href: "/student", icon: <LuLayoutList /> },
            { name: "My Attendance", href: "/student/attendance", icon: <LuClipboardCheck /> },
        ],
        superadmin: [
            { name: "Organizations", href: "/superadmin/organizations", icon: <LuShieldCheck /> },
            { name: "Admins", href: "/superadmin/admins", icon: <LuUsers /> },
        ]
    };

    const currentRole = user?.role?.toLowerCase() || "";
    const menuItems = roleMenus[currentRole] || [];

    return (
        <aside className="fixed left-0 top-0 h-screen w-72 bg-white border-r border-slate-100 flex flex-col z-50">
            {/* Sidebar Header */}
            <div className="p-8 pb-10">
                <div className="flex items-center gap-4 mb-8">
                    <div className="h-12 w-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-2xl shadow-slate-200">
                        {user?.name?.substring(0, 1) || "C"}
                    </div>
                    <div>
                        <h2 className="text-lg font-black text-slate-900 leading-tight mb-0 tracking-tight">CampusFlow</h2>
                        <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.3em]">
                            {currentRole || "User"}
                        </p>
                    </div>
                </div>

                {user && (
                    <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100 flex items-center gap-4">
                        <div className="h-10 w-10 bg-white rounded-xl flex items-center justify-center text-sm border border-slate-200 shadow-sm text-slate-900">
                            <LuUser className="h-5 w-5 text-blue-500" />
                        </div>
                        <div className="overflow-hidden">
                            <div className="text-xs font-black text-slate-900 truncate">{user.name}</div>
                            <div className="text-[9px] font-bold text-slate-400 truncate uppercase tracking-widest">{user.orgId || "Institution"}</div>
                        </div>
                    </div>
                )}
            </div>
 
            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto px-4 space-y-2 custom-scrollbar">
                <div className="px-4 mb-4 text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Navigation</div>
                {menuItems.map((item) => {
                    const isActive = pathname === item.href || (item.href !== "/admin/dashboard" && pathname.startsWith(item.href.replace("/list", "")));
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={`flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 group ${isActive
                                ? "bg-slate-900 text-white font-bold shadow-xl shadow-slate-200"
                                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                                }`}
                        >
                            <span className={`text-xl transition-transform duration-300 ${isActive ? "" : "group-hover:scale-110 group-hover:text-blue-600"}`}>
                                {item.icon}
                            </span>
                            <span className="text-sm tracking-tight">{item.name}</span>
                            {isActive && <div className="ml-auto h-1.5 w-1.5 bg-blue-400 rounded-full"></div>}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer / Logout */}
            <div className="p-6 border-t border-slate-50">
                <button
                    onClick={logout}
                    className="w-full flex items-center gap-4 px-5 py-4 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-2xl transition-all font-black text-xs uppercase tracking-widest group border-none bg-transparent cursor-pointer outline-none"
                >
                    <LuLogOut className="text-lg group-hover:-translate-x-1 transition-transform" />
                    <span>Sign Out</span>
                </button>
            </div>
        </aside>
    );
}
