import RoleGuard from "@/components/common/RoleGuard";

export default function FacultyLayout({ children }) {
    return (
        <RoleGuard allowedRoles={["FACULTY"]}>
            <div className="min-h-screen bg-slate-50 p-8">
                {children}
            </div>
        </RoleGuard>
    );
}
