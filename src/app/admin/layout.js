import Sidebar from "@/components/Sidebar";
import RoleGuard from "@/components/common/RoleGuard";

export default function AdminLayout({ children }) {
    return (
        <RoleGuard allowedRoles={["ADMIN", "SUPERADMIN"]}>
            <div className="min-h-screen bg-slate-50 flex">
                <Sidebar />
                <main className="flex-1 ml-64 p-8">
                    {children}
                </main>
            </div>
        </RoleGuard>
    );
}
