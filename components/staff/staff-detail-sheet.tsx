import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Staff } from "@/types/staff";
import { formatDate } from "@/utils/format-date";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { RecentActivity } from "@/components/activity/recent-activity";
import { KeyRound, Shield, User } from "lucide-react";

interface StaffDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staff: Staff | null;
}

export default function StaffDetailSheet({
  open,
  onOpenChange,
  staff,
}: StaffDetailSheetProps) {
  if (!staff) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-xl">
        <SheetHeader className="border-b border-admin-line-soft px-6 pt-6 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle className="text-xl font-bold text-admin-ink">
              {staff.name}
            </SheetTitle>
            <StatusBadge
              kind="flow"
              status={staff.isActive ? "ACTIVE" : "DISABLED"}
              label={staff.isActive ? "Active" : "Suspended"}
              tone={staff.isActive ? "success" : "danger"}
            />
            {staff.mustChangePassword && (
              <Badge variant="warning">
                <KeyRound className="size-3" />
                Temporary password
              </Badge>
            )}
          </div>
          <SheetDescription className="flex flex-wrap items-center gap-2 pt-1 text-admin-muted">
            <span>{staff.email}</span>
            <span aria-hidden="true">·</span>
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-admin-strong">
              {staff.adminCode}
            </span>
          </SheetDescription>
        </SheetHeader>

        <div className="px-6 py-5">
          <Tabs defaultValue="details">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="details">Profile details</TabsTrigger>
              <TabsTrigger value="activity">Recent activity</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="mt-5 space-y-4">
              <section className="rounded-2xl border border-admin-line bg-card p-4">
                <h3 className="mb-3 flex items-center gap-2 border-b border-admin-line-soft pb-2 text-xs font-bold tracking-[0.06em] uppercase text-admin-subtle">
                  <User className="size-3.5 text-brand-blue" />
                  Identity &amp; access
                </h3>
                <dl className="grid grid-cols-1 gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium text-admin-muted">
                      Email
                    </dt>
                    <dd className="mt-0.5 font-semibold text-admin-ink">
                      {staff.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-admin-muted">
                      Admin code
                    </dt>
                    <dd className="mt-0.5">
                      <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-admin-strong">
                        {staff.adminCode}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-admin-muted">
                      Role
                    </dt>
                    <dd className="mt-1">
                      <Badge variant="info">{staff.role.name}</Badge>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-admin-muted">
                      Last active
                    </dt>
                    <dd className="mt-0.5 font-medium text-admin-strong">
                      {staff.lastActive
                        ? formatDate(staff.lastActive)
                        : "Never signed in"}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-2xl border border-admin-line bg-card p-4">
                <div className="mb-3 flex items-center justify-between border-b border-admin-line-soft pb-2">
                  <h3 className="flex items-center gap-2 text-xs font-bold tracking-[0.06em] uppercase text-admin-subtle">
                    <Shield className="size-3.5 text-brand-blue" />
                    Granted permissions
                  </h3>
                  <span className="text-xs font-medium text-admin-muted">
                    {staff.role.permissions.length}
                  </span>
                </div>
                {staff.role.permissions.length === 0 ? (
                  <p className="text-xs text-admin-muted">
                    No explicit permissions assigned to this role.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {staff.role.permissions.map((p) => (
                      <Badge
                        key={p}
                        variant="neutral"
                        className="font-mono text-[11px] font-semibold"
                      >
                        {p}
                      </Badge>
                    ))}
                  </div>
                )}
              </section>
            </TabsContent>

            <TabsContent value="activity" className="mt-5">
              <RecentActivity adminId={staff.id} />
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}
