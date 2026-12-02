"use client";

import { useState } from "react";
import {
  useRoles,
  useCreateRole,
  useUpdateRole,
  useDeleteRole,
} from "@/hooks/staff/use-staff";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Plus,
  Trash2,
  Lock,
  Check,
  AlertTriangle,
  Pencil,
  Shield,
} from "lucide-react";
import { PermissionSelector } from "@/components/ui/permission-selector";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Role } from "@/types/staff";
import { SUPER_ADMIN_ROLE_NAME } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function RolesTable() {
  const { data: roles, isLoading } = useRoles();
  const { mutate: createRole, isPending: isCreating } = useCreateRole();
  const { mutate: updateRole, isPending: isUpdating } = useUpdateRole();
  const { mutate: deleteRole } = useDeleteRole();

  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [draftOverride, setDraftOverride] = useState<{
    roleId: string;
    name: string;
    description: string;
    permissions: string[];
  } | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createDraft, setCreateDraft] = useState({
    name: "",
    description: "",
    permissions: [] as string[],
  });
  const [deleteConfirm, setDeleteConfirm] = useState<Role | null>(null);

  const selectedRole =
    roles?.find((r) => r.id === selectedRoleId) ?? roles?.[0] ?? null;

  const editDraft =
    selectedRole && draftOverride?.roleId === selectedRole.id
      ? draftOverride
      : {
          roleId: selectedRole?.id ?? "",
          name: selectedRole?.name ?? "",
          description: selectedRole?.description ?? "",
          permissions: selectedRole?.permissions ?? [],
        };

  const updateDraft = (
    updater: (prev: {
      roleId: string;
      name: string;
      description: string;
      permissions: string[];
    }) => {
      roleId: string;
      name: string;
      description: string;
      permissions: string[];
    },
  ) => {
    if (!selectedRole) return;
    setDraftOverride((prev) => {
      const base =
        prev && prev.roleId === selectedRole.id
          ? prev
          : {
              roleId: selectedRole.id,
              name: selectedRole.name,
              description: selectedRole.description ?? "",
              permissions: selectedRole.permissions,
            };
      return updater(base);
    });
  };

  const handleSelectRole = (role: Role) => {
    setSelectedRoleId(role.id);
    setDraftOverride(null);
  };

  const handleOpenCreate = () => {
    setCreateDraft({ name: "", description: "", permissions: [] });
    setCreateOpen(true);
  };

  const handleCreateSubmit = () => {
    if (!createDraft.name.trim()) return;
    createRole(
      {
        name: createDraft.name.trim(),
        description: createDraft.description.trim() || undefined,
        permissions: createDraft.permissions,
      },
      {
        onSuccess: () => {
          setCreateOpen(false);
          setCreateDraft({ name: "", description: "", permissions: [] });
        },
      },
    );
  };

  const handleSaveSelected = () => {
    if (!selectedRole || !editDraft.name.trim()) return;
    updateRole(
      {
        id: selectedRole.id,
        payload: {
          name: editDraft.name.trim(),
          description: editDraft.description.trim() || undefined,
          permissions: editDraft.permissions,
        },
      },
      {
        onSuccess: () => setDraftOverride(null),
      },
    );
  };

  const handleDelete = () => {
    if (!deleteConfirm) return;
    deleteRole(deleteConfirm.id, {
      onSuccess: () => {
        setDeleteConfirm(null);
        if (selectedRoleId === deleteConfirm.id) {
          setSelectedRoleId(null);
        }
      },
    });
  };

  const isBuiltIn = (role: Role) => role.name === SUPER_ADMIN_ROLE_NAME;

  if (isLoading) {
    return (
      <div className="flex h-48 items-center justify-center rounded-2xl border border-admin-line bg-card">
        <Loader2 className="size-6 animate-spin text-brand-blue" />
      </div>
    );
  }

  if (!roles || roles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-admin-line bg-card py-14 text-center">
        <Shield className="size-9 text-admin-muted opacity-30" />
        <div>
          <p className="text-sm font-semibold text-admin-ink">No roles found</p>
          <p className="mt-0.5 text-xs text-admin-muted">
            Create your first role to control console permissions.
          </p>
        </div>
        <Button onClick={handleOpenCreate}>
          <Plus className="size-4" />
          Create role
        </Button>
      </div>
    );
  }

  const selectedIsBuiltIn = selectedRole ? isBuiltIn(selectedRole) : false;

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
      {/* Left rail: Roles list */}
      <section
        aria-label="Roles"
        className="w-full shrink-0 overflow-hidden rounded-2xl border border-admin-line bg-card lg:w-[290px]"
      >
        <div className="flex items-center justify-between gap-2 border-b border-admin-line-soft px-[18px] py-3.5">
          <h2 className="flex items-center gap-2 text-base font-bold text-admin-ink">
            <Shield className="size-[18px] text-brand-blue" />
            Roles
          </h2>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={handleOpenCreate}
            aria-label="New role"
            title="New role"
          >
            <Plus className="size-4" />
          </Button>
        </div>

        <div className="flex flex-col gap-1.5 p-3">
          {roles.map((r) => {
            const active = selectedRole?.id === r.id;
            const builtIn = isBuiltIn(r);
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelectRole(r)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2.5 text-left transition-colors",
                  active
                    ? "bg-admin-tint text-brand-blue"
                    : "bg-transparent text-admin-ink hover:bg-muted/70",
                )}
              >
                <span className="flex min-w-0 flex-col">
                  <strong className="truncate text-sm font-semibold">
                    {r.name}
                  </strong>
                  <span className="text-xs text-admin-muted">
                    {builtIn
                      ? "All permissions"
                      : `${r.permissions.length} permission${r.permissions.length === 1 ? "" : "s"}`}
                  </span>
                </span>
                {builtIn && (
                  <Badge variant="neutral">
                    <Lock className="size-3" />
                    Built-in
                  </Badge>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Right panel: Selected role editor */}
      {selectedRole && (
        <section
          aria-labelledby="role-editor-heading"
          className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-admin-line bg-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-admin-line-soft px-[18px] py-3.5">
            <h2
              id="role-editor-heading"
              className="flex items-center gap-2 text-base font-bold text-admin-ink"
            >
              {selectedIsBuiltIn ? (
                <Lock className="size-[18px] text-admin-muted" />
              ) : (
                <Pencil className="size-[18px] text-brand-blue" />
              )}
              {selectedRole.name}
            </h2>
            <span className="text-xs font-medium text-admin-muted">
              {selectedIsBuiltIn
                ? "Protected system role"
                : `${editDraft.permissions.length} permission${editDraft.permissions.length === 1 ? "" : "s"} selected`}
            </span>
          </div>

          <div className="space-y-4 p-[18px]">
            {selectedIsBuiltIn ? (
              <div className="space-y-4">
                <div className="mls-note mls-note-info">
                  <Lock />
                  <span>
                    Super Administrator is a built-in role with unrestricted
                    access to every area of the console. Its name and
                    permissions cannot be modified or deleted.
                  </span>
                </div>

                {selectedRole.permissions.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[13px] font-semibold text-admin-strong">
                      Granted permissions
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedRole.permissions.map((perm) => (
                        <Badge
                          key={perm}
                          variant="neutral"
                          className="font-mono text-[11px] font-semibold"
                        >
                          {perm}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-[13px] font-semibold text-admin-strong">
                      Role name
                    </Label>
                    <Input
                      className="mls-field h-10 rounded-[10px]"
                      value={editDraft.name}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      placeholder="e.g. Operations"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] font-semibold text-admin-strong">
                      Description
                    </Label>
                    <Input
                      className="mls-field h-10 rounded-[10px]"
                      value={editDraft.description}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      placeholder="What this role is responsible for"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[13px] font-semibold text-admin-strong">
                    Permissions
                  </Label>
                  <div className="rounded-xl border border-admin-line bg-background p-4">
                    <PermissionSelector
                      selectedPermissions={editDraft.permissions}
                      onChange={(perms) =>
                        updateDraft((prev) => ({
                          ...prev,
                          permissions: perms,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="mls-note mls-note-warn">
                  <AlertTriangle />
                  <span>
                    Changes apply the next time each staff member with this role
                    loads a page.
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <Button
                    variant="destructive-outline"
                    onClick={() => setDeleteConfirm(selectedRole)}
                  >
                    <Trash2 className="size-4" />
                    Delete role
                  </Button>
                  <Button
                    onClick={handleSaveSelected}
                    disabled={isUpdating || !editDraft.name.trim()}
                  >
                    {isUpdating ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Check className="size-4" />
                    )}
                    Save role
                  </Button>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* Create Role Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create custom role</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-[13px] font-semibold text-admin-strong">
                  Role name
                </Label>
                <Input
                  className="mls-field h-10 rounded-[10px]"
                  value={createDraft.name}
                  onChange={(e) =>
                    setCreateDraft({ ...createDraft, name: e.target.value })
                  }
                  placeholder="e.g. Support Agent"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] font-semibold text-admin-strong">
                  Description
                </Label>
                <Input
                  className="mls-field h-10 rounded-[10px]"
                  value={createDraft.description}
                  onChange={(e) =>
                    setCreateDraft({
                      ...createDraft,
                      description: e.target.value,
                    })
                  }
                  placeholder="Optional short description"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[13px] font-semibold text-admin-strong">
                Permissions
              </Label>
              <ScrollArea className="h-[380px] rounded-xl border border-admin-line bg-background p-4">
                <PermissionSelector
                  selectedPermissions={createDraft.permissions}
                  onChange={(perms) =>
                    setCreateDraft({ ...createDraft, permissions: perms })
                  }
                />
              </ScrollArea>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateSubmit}
              disabled={isCreating || !createDraft.name.trim()}
            >
              {isCreating && <Loader2 className="size-4 animate-spin" />}
              Create role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteConfirm}
        onOpenChange={(open) => !open && setDeleteConfirm(null)}
        title="Delete role"
        description={`Are you sure you want to delete the "${deleteConfirm?.name}" role? This cannot be undone and will fail if any staff members are currently assigned to it.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
