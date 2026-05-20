"use client";

import { useAuth } from "@/providers/authProvider";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * RoleGuard Component
 * Enforces access control based on user roles.
 * 
 * Usage: 
 * <RoleGuard allowedRoles={["ADMIN", "SUPERADMIN"]}>
 *   <YourProtectedPage />
 * </RoleGuard>
 */
export default function RoleGuard({ children, allowedRoles }) {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading) {
            if (!user) {
                router.push("/");
            } else if (allowedRoles && !allowedRoles.includes(user.role)) {
                // Unauthorized role - send to their own dashboard
                if (user.role === "STUDENT") router.push("/student");
                else if (user.role === "FACULTY") router.push("/faculty");
                else if (user.role === "ADMIN") router.push("/admin/dashboard");
                else router.push("/");
            }
        }      
    }, [user, loading, router, allowedRoles]);

    if (loading || !user || (allowedRoles && !allowedRoles.includes(user.role))) {
        return (
            <div className="flex flex-col items-center justify-center h-screen bg-slate-50">
                <div className="relative">
                    <div className="h-10 w-10 border-4 border-blue-500/10 border-t-blue-600 rounded-full animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="h-1.5 w-1.5 bg-blue-600 rounded-full animate-pulse" />
                    </div>
                </div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] mt-6 animate-pulse">Access Verification</p>
            </div>
        );
    }
 return children;
}