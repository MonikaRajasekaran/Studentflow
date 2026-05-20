import RoleGuard from "@/components/common/RoleGuard";

export default function StudentLayout({ children }) {
    return (
        <RoleGuard allowedRoles={["STUDENT"]}>
            {children}
        </RoleGuard>
    );
}
