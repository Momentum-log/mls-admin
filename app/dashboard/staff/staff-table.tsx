"use client";

import { useMemo, useState } from "react";
import {
  useStaff,
  useCreateStaff,
  useSuspendStaff,
  useEnableStaff,
  useDeleteStaff,
  useAssignStaffRole,
  useResetStaffPassword,
  useRoles,
} from "@/hooks/staff/use-staff";
import { Staff } from "@/types/staff";
import { SUPER_ADMIN_ROLE_NAME } from "@/lib/rbac";
import { formatDate } from "@/utils/format-date";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Plus,
  MoreHorizontal,
  ShieldOff,
  ShieldCheck,
  Trash2,
  Edit,
  KeyRound,
  Search,
  Info,
  Mail,
  UserPlus,
  Users,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import StaffDetailSheet from "@/components/staff/staff-detail-sheet";
import { PermissionSelector } from "@/components/ui/permission-selector";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

type StatusFilter = "ALL" | "ACTIVE" | "SUSPENDED";

export default function StaffTable() {
  const { data: staffList, isLoading } = useStaff();
  const { data: roles } = useRoles();

  const { mutate: createStaff, isPending: isCreating } = useCreateStaff();
  const { mutate: suspendStaff } = useSuspendStaff();
  const { mutate: enableStaff } = useEnableStaff();
  const { mutate: deleteStaff } = useDeleteStaff();
  const { mutate: assignRole } = useAssignStaffRole();
  const { mutate: resetPassword } = useResetStaffPassword();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [isInlineRole, setIsInlineRole] = useState(false);
  const [newStaff, setNewStaff] = useState({
    name: "",
    email: "",
    roleId: "",
    inlineRole: { name: "", permissions: [] as string[] },
  });

  const [confirmAction, setConfirmAction] = useState<{
    type: "suspend" | "enable" | "delete" | "reset";
    staff: Staff;
  } | null>(null);

  const [assignRoleOpen, setAssignRoleOpen] = useState<{
    staff: Staff;
    roleId: string;
    notify: boolean;
  } | null>(null);

  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const counts = useMemo(() => {
    const list = staffList ?? [];
    const active = list.filter((s) => s.isActive).length;
    return {
      all: list.length,
      active,
      suspended: list.length - active,
    };
  }, [staffList]);

  const filteredStaff = useMemo(() => {
    const list = staffList ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((s) => {
      if (statusFilter === "ACTIVE" && !s.isActive) return false;
      if (statusFilter === "SUSPENDED" && s.isActive) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.adminCode.toLowerCase().includes(q) ||
        s.role.name.toLowerCase().includes(q)
      );
    });
  }, [staffList, search, statusFilter]);

  const handleRowClick = (staff: Staff) => {
    setSelectedStaff(staff);
    setIsSheetOpen(true);
  };

  const handleCreate = () => {
    if (!newStaff.name || !newStaff.email) return;
    if (!isInlineRole && !newStaff.roleId) return;
    if (isInlineRole && !newStaff.inlineRole.name) return;

    createStaff(
      {
        name: newStaff.name,
        email: newStaff.email,
        roleId: isInlineRole ? undefined : newStaff.roleId,
        inlineRole: isInlineRole ? newStaff.inlineRole : undefined,
      },
      {
        onSuccess: () => {
          setCreateOpen(false);
          setIsInlineRole(false);
          setNewStaff({
            name: "",
            email: "",
            roleId: "",
            inlineRole: { name: "", permissions: [] },
          });
        },
      },
    );
  };

  const handleConfirmAction = () => {
    if (!confirmAction) return;
    if (confirmAction.type === "suspend") suspendStaff(confirmAction.staff.id);
    if (confirmAction.type === "enable") enableStaff(confirmAction.staff.id);
    if (confirmAction.type === "delete") deleteStaff(confirmAction.staff.id);
    if (confirmAction.type === "reset") resetPassword(confirmAction.staff.id);
    setConfirmAction(null);
  };

  const handleAssignRole = () => {
    if (!assignRoleOpen) return;
    assignRole(
      {
        id: assignRoleOpen.staff.id,
        payload: {
          roleId: assignRoleOpen.roleId,
          notify: assignRoleOpen.notify,
        },
      },
      { onSuccess: () => setAssignRoleOpen(null) },
    );
  };

  // The Super Admin role record is protected server-side too, so matching on
  // its name here keeps the two consistent.
  const isProtected = (s: Staff) => s.role.name === SUPER_ADMIN_ROLE_NAME;

  const chips: { id: StatusFilter; label: string; count: number }[] = [
    { id: "ALL", label: "All", count: counts.all },
    { id: "ACTIVE", label: "Active", count: counts.active },
    { id: "SUSPENDED", label: "Suspended", count: counts.suspended },
  ];

  return (
    <div className="space-y-4">
      <section
        aria-label="Staff members"
        className="overflow-hidden rounded-2xl border border-admin-line bg-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-admin-line-soft px-[18px] py-3.5">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <label className="mls-field flex h-10 min-w-[220px] flex-[0_1_320px] items-center gap-2 rounded-xl px-3">
              <Search className="size-4 shrink-0 text-admin-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name, email, or admin code"
                aria-label="Search staff"
                className="min-w-0 flex-1 border-0 bg-transparent text-sm font-medium text-foreground outline-none placeholder:text-admin-muted"
              />
            </label>

            <div className="flex flex-wrap items-center gap-1.5">
              {chips.map((chip) => {
                const active = statusFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setStatusFilter(chip.id)}
                    className={cn(
                      "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold transition-colors",
                      active
                        ? "border-admin-ink bg-admin-ink text-primary-foreground"
                        : "border-admin-line bg-card text-admin-strong hover:bg-muted",
                    )}
                  >
                    <span>{chip.label}</span>
                    <span className="text-xs font-bold opacity-75 tabular-nums">
                      {chip.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            Add staff member
          </Button>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-admin-line bg-background hover:bg-background">
                <TableHead className="text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle">
                  Admin code
                </TableHead>
                <TableHead className="text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle">
                  Name
                </TableHead>
                <TableHead className="text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle">
                  Email
                </TableHead>
                <TableHead className="text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle">
                  Role
                </TableHead>
                <TableHead className="text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle">
                  Status
                </TableHead>
                <TableHead className="text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle">
                  Last active
                </TableHead>
                <TableHead className="text-right text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <Loader2 className="mx-auto size-6 animate-spin text-brand-blue" />
                  </TableCell>
                </TableRow>
              ) : filteredStaff.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-36 text-center">
                    <div className="flex flex-col items-center gap-1.5 text-admin-muted">
                      <Users className="size-8 opacity-30" />
                      <p className="text-sm font-medium text-admin-strong">
                        No staff members match these filters.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredStaff.map((s) => (
                  <TableRow
                    key={s.id}
                    className="group cursor-pointer border-b border-admin-line-soft transition-colors hover:bg-admin-tint/50"
                    onClick={() => handleRowClick(s)}
                  >
                    <TableCell className="font-mono text-[13px] text-admin-subtle">
                      {s.adminCode}
                    </TableCell>
                    <TableCell className="font-semibold text-admin-ink">
                      {s.name}
                    </TableCell>
                    <TableCell className="text-admin-muted">{s.email}</TableCell>
                    <TableCell>
                      <Badge variant="info">{s.role.name}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge
                          kind="flow"
                          status={s.isActive ? "ACTIVE" : "DISABLED"}
                          label={s.isActive ? "Active" : "Suspended"}
                          tone={s.isActive ? "success" : "danger"}
                        />
                        {s.mustChangePassword && (
                          <Badge variant="warning">
                            <KeyRound className="size-3" />
                            Temporary password
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm whitespace-nowrap text-admin-muted">
                      {s.lastActive ? formatDate(s.lastActive) : "Never"}
                    </TableCell>
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {!isProtected(s) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Actions for ${s.name}`}
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => handleRowClick(s)}>
                              <Edit className="mr-2 size-4" />
                              View details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                setAssignRoleOpen({
                                  staff: s,
                                  roleId: s.role.id,
                                  notify: true,
                                })
                              }
                            >
                              <Edit className="mr-2 size-4" />
                              Change role
                            </DropdownMenuItem>
                            {s.isActive && (
                              <DropdownMenuItem
                                onClick={() =>
                                  setConfirmAction({ type: "reset", staff: s })
                                }
                              >
                                <KeyRound className="mr-2 size-4" />
                                Reset password
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            {s.isActive ? (
                              <DropdownMenuItem
                                className="text-warning-fg focus:text-warning-fg"
                                onClick={() =>
                                  setConfirmAction({
                                    type: "suspend",
                                    staff: s,
                                  })
                                }
                              >
                                <ShieldOff className="mr-2 size-4" />
                                Suspend
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                className="text-success-fg focus:text-success-fg"
                                onClick={() =>
                                  setConfirmAction({ type: "enable", staff: s })
                                }
                              >
                                <ShieldCheck className="mr-2 size-4" />
                                Reinstate
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              className="text-danger-fg focus:text-danger-fg"
                              onClick={() =>
                                setConfirmAction({ type: "delete", staff: s })
                              }
                            >
                              <Trash2 className="mr-2 size-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <div className="mls-note mls-note-info">
        <Info />
        <span>
          Suspending signs the person out everywhere at once. You can&apos;t
          suspend yourself or the last Super Administrator.
        </span>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="mb-2 inline-flex size-11 items-center justify-center rounded-[14px] bg-info-bg text-info-fg">
              <UserPlus className="size-5" />
            </div>
            <DialogTitle>Add staff member</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-[13px] font-semibold text-admin-strong">
                  Full name
                </Label>
                <Input
                  className="mls-field h-10 rounded-[10px]"
                  value={newStaff.name}
                  onChange={(e) =>
                    setNewStaff({ ...newStaff, name: e.target.value })
                  }
                  placeholder="Full name"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] font-semibold text-admin-strong">
                  Work email
                </Label>
                <Input
                  type="email"
                  className="mls-field h-10 rounded-[10px]"
                  value={newStaff.email}
                  onChange={(e) =>
                    setNewStaff({ ...newStaff, email: e.target.value })
                  }
                  placeholder="name@company.com"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-admin-line bg-background px-3.5 py-2.5">
                <div className="space-y-0.5">
                  <Label className="text-[13px] font-semibold text-admin-ink">
                    Create custom role inline
                  </Label>
                  <p className="text-xs text-admin-muted">
                    Define permissions for this staff member as a new role
                  </p>
                </div>
                <Switch
                  checked={isInlineRole}
                  onCheckedChange={setIsInlineRole}
                />
              </div>

              {isInlineRole ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-[13px] font-semibold text-admin-strong">
                      New role name
                    </Label>
                    <Input
                      className="mls-field h-10 rounded-[10px]"
                      value={newStaff.inlineRole.name}
                      onChange={(e) =>
                        setNewStaff({
                          ...newStaff,
                          inlineRole: {
                            ...newStaff.inlineRole,
                            name: e.target.value,
                          },
                        })
                      }
                      placeholder="e.g., Customer Support Tier 2"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] font-semibold text-admin-strong">
                      Permissions
                    </Label>
                    <ScrollArea className="h-[250px] rounded-xl border border-admin-line bg-background p-4">
                      <PermissionSelector
                        selectedPermissions={newStaff.inlineRole.permissions}
                        onChange={(perms) =>
                          setNewStaff({
                            ...newStaff,
                            inlineRole: {
                              ...newStaff.inlineRole,
                              permissions: perms,
                            },
                          })
                        }
                      />
                    </ScrollArea>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label className="text-[13px] font-semibold text-admin-strong">
                    Role
                  </Label>
                  <Select
                    value={newStaff.roleId}
                    onValueChange={(val) =>
                      setNewStaff({ ...newStaff, roleId: val })
                    }
                  >
                    <SelectTrigger className="mls-field h-10 rounded-[10px]">
                      <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles?.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="mls-note mls-note-cust">
              <Mail />
              <span>
                They get an email with a temporary password and must change it
                on first sign-in.
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={
                isCreating ||
                !newStaff.name ||
                !newStaff.email ||
                (!isInlineRole && !newStaff.roleId) ||
                (isInlineRole && !newStaff.inlineRole.name)
              }
            >
              {isCreating && <Loader2 className="size-4 animate-spin" />}
              {isInlineRole ? "Create role & invite" : "Add and send invite"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!assignRoleOpen}
        onOpenChange={(open) => !open && setAssignRoleOpen(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Change role for {assignRoleOpen?.staff.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-[13px] font-semibold text-admin-strong">
                Select new role
              </Label>
              <Select
                value={assignRoleOpen?.roleId}
                onValueChange={(val) =>
                  setAssignRoleOpen((prev) =>
                    prev ? { ...prev, roleId: val } : null,
                  )
                }
              >
                <SelectTrigger className="mls-field h-10 rounded-[10px]">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  {roles?.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator />

            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <Label className="text-[13px] font-semibold text-admin-ink">
                  Notify staff member
                </Label>
                <p className="text-xs text-admin-muted">
                  Send an email notification about this role change
                </p>
              </div>
              <Switch
                checked={assignRoleOpen?.notify}
                onCheckedChange={(checked) =>
                  setAssignRoleOpen((prev) =>
                    prev ? { ...prev, notify: checked } : null,
                  )
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAssignRoleOpen(null)}>
              Cancel
            </Button>
            <Button onClick={handleAssignRole}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {confirmAction && (
        <ConfirmDialog
          open={!!confirmAction}
          onOpenChange={(open) => !open && setConfirmAction(null)}
          title={
            confirmAction.type === "suspend"
              ? "Suspend staff member"
              : confirmAction.type === "enable"
                ? "Reinstate staff member"
                : confirmAction.type === "reset"
                  ? "Reset password"
                  : "Delete staff member"
          }
          description={
            confirmAction.type === "suspend"
              ? `Are you sure you want to suspend ${confirmAction.staff.name}? They will lose access immediately.`
              : confirmAction.type === "enable"
                ? `Restore access for ${confirmAction.staff.name}?`
                : confirmAction.type === "reset"
                  ? `Email ${confirmAction.staff.name} (${confirmAction.staff.email}) a new temporary password? Their current password stops working, they are signed out everywhere, and they must choose a new password at their next sign-in.`
                  : `Are you sure you want to permanently delete ${confirmAction.staff.name}? This action cannot be undone.`
          }
          confirmLabel={
            confirmAction.type === "delete"
              ? "Delete"
              : confirmAction.type === "reset"
                ? "Reset and email"
                : "Confirm"
          }
          destructive={
            confirmAction.type === "delete" || confirmAction.type === "suspend"
          }
          onConfirm={handleConfirmAction}
        />
      )}

      <StaffDetailSheet
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        staff={selectedStaff}
      />
    </div>
  );
}
