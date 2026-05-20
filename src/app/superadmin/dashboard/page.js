"use client";

import { useAuth } from "@/providers/authProvider";

export default function SuperAdminDashboard() {
    const { user, loading: authLoading } = useAuth();

    if (authLoading) return <div className="p-8 text-center text-slate-500 font-medium">Loading control center...</div>;
    if (!user || user.role !== "SUPERADMIN") return <div className="p-8 text-center text-red-500 border border-red-200 m-8 rounded-2xl bg-red-50">⚠️ Access denied. Administrators only.</div>;

    return (
        <div className="container max-w-6xl">
            <h1>Super Admin Dashboard</h1>
            <p className="text-slate-500 mb-12 italic text-lg">System-wide Management</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
                <a 
                    href="/superadmin/organizations" 
                    className="card p-10 hover:border-blue-500 hover:shadow-lg transition-all group"
                >
                    <div className="text-4xl mb-4 grayscale group-hover:grayscale-0 transition-all">🏢</div>
                    <h2 className="mb-0">Organizations</h2>
                    <p className="text-slate-400 text-sm mt-2">Manage institutions and schools</p>
                </a>

                <a 
                    href="/superadmin/admins" 
                    className="card p-10 hover:border-blue-500 hover:shadow-lg transition-all group"
                >
                    <div className="text-4xl mb-4 grayscale group-hover:grayscale-0 transition-all">👤</div>
                    <h2 className="mb-0">Institution Admins</h2>
                    <p className="text-slate-400 text-sm mt-2">Manage administrative users</p>
                </a>
            </div>
        </div>
    );
}
