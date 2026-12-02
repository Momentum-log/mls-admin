import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminTopbar } from "@/components/admin-topbar";
import { ForcePasswordChange } from "@/components/force-password-change";
import { PermissionGuard } from "@/components/permission-guard";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ForcePasswordChange>
      <div className="min-h-screen relative bg-background">
        <div className="hidden h-full md:flex md:w-[264px] md:flex-col md:fixed md:inset-y-0 z-30">
          <AdminSidebar />
        </div>
        <div className="md:pl-[264px] min-h-screen flex flex-col">
          <AdminTopbar />
          <main className="w-full max-w-[1400px] mx-auto px-4 py-6 md:px-8 md:pb-12 flex-1">
            <PermissionGuard>{children}</PermissionGuard>
          </main>
        </div>
      </div>
    </ForcePasswordChange>
  );
}
