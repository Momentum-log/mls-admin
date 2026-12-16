"use client";

import React, { useState } from "react";
import {
  Loader2,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Can } from "@/components/auth/can";
import {
  useCreateDiscount,
  useDeleteDiscount,
  useDiscounts,
  useUpdateDiscount,
} from "@/hooks/admin/use-discounts";
import type {
  DiscountCode,
  DiscountType,
  UpsertDiscountPayload,
} from "@/types/discount";

function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function DiscountFormDialog({
  initial,
  onClose,
}: {
  initial: DiscountCode | null;
  onClose: () => void;
}) {
  const { mutateAsync: create, isPending: creating } = useCreateDiscount();
  const { mutateAsync: update, isPending: updating } = useUpdateDiscount();

  const [code, setCode] = useState(initial?.code ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [discountType, setDiscountType] = useState<DiscountType>(
    initial?.discountType ?? "PERCENTAGE",
  );
  const [discountValue, setDiscountValue] = useState(
    String(initial?.discountValue ?? 100),
  );
  const [currency, setCurrency] = useState<"PLN" | "EUR" | "NGN">(
    initial?.currency ?? "PLN",
  );
  const [includesVat, setIncludesVat] = useState(initial?.includesVat ?? true);
  const [maxDiscountAmount, setMaxDiscountAmount] = useState(
    initial?.maxDiscountAmount != null ? String(initial.maxDiscountAmount) : "",
  );
  const [minOrderAmount, setMinOrderAmount] = useState(
    initial?.minOrderAmount != null ? String(initial.minOrderAmount) : "",
  );
  const [maxTotalUses, setMaxTotalUses] = useState(
    initial?.maxTotalUses != null ? String(initial.maxTotalUses) : "",
  );
  const [maxUsesPerUser, setMaxUsesPerUser] = useState(
    initial?.maxUsesPerUser != null ? String(initial.maxUsesPerUser) : "",
  );
  const [startsAt, setStartsAt] = useState(toDateTimeLocal(initial?.startsAt));
  const [expiresAt, setExpiresAt] = useState(
    toDateTimeLocal(initial?.expiresAt),
  );
  const [restrictedUsersRaw, setRestrictedUsersRaw] = useState(
    initial?.restrictedUserIds?.join(", ") ?? "",
  );
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);

  const isSaving = creating || updating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userIds = restrictedUsersRaw
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: UpsertDiscountPayload = {
      code: code.trim().toUpperCase(),
      description: description.trim() || null,
      discountType,
      discountValue: Number(discountValue),
      currency: discountType === "FIXED_AMOUNT" ? currency : null,
      includesVat,
      maxDiscountAmount:
        discountType === "PERCENTAGE" && maxDiscountAmount.trim()
          ? Number(maxDiscountAmount)
          : null,
      minOrderAmount: minOrderAmount.trim() ? Number(minOrderAmount) : null,
      maxTotalUses: maxTotalUses.trim() ? parseInt(maxTotalUses, 10) : null,
      maxUsesPerUser: maxUsesPerUser.trim()
        ? parseInt(maxUsesPerUser, 10)
        : null,
      startsAt: startsAt ? new Date(startsAt).toISOString() : null,
      expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      isActive,
      restrictedUserIds: userIds,
    };

    try {
      if (initial) {
        await update({ id: initial.id, payload });
      } else {
        await create(payload);
      }
      onClose();
    } catch {
      // Toasted by mutation hook
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="disc-code">Coupon code *</Label>
          <Input
            id="disc-code"
            required
            className="uppercase font-mono"
            placeholder="e.g. TEST100, STUDENT5"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="disc-type">Discount type *</Label>
          <Select
            value={discountType}
            onValueChange={(v) => setDiscountType(v as DiscountType)}
          >
            <SelectTrigger id="disc-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
              <SelectItem value="FIXED_AMOUNT">Fixed amount</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="disc-val">
            Value * ({discountType === "PERCENTAGE" ? "1–100%" : currency})
          </Label>
          <Input
            id="disc-val"
            type="number"
            required
            min="0.01"
            max={discountType === "PERCENTAGE" ? "100" : undefined}
            step="0.01"
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
          />
        </div>

        {discountType === "FIXED_AMOUNT" ? (
          <div className="space-y-1.5">
            <Label htmlFor="disc-currency">Currency *</Label>
            <Select
              value={currency}
              onValueChange={(v) => setCurrency(v as "PLN" | "EUR" | "NGN")}
            >
              <SelectTrigger id="disc-currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PLN">PLN</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
                <SelectItem value="NGN">NGN</SelectItem>
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="disc-cap">Max discount cap (optional)</Label>
            <Input
              id="disc-cap"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Unlimited"
              value={maxDiscountAmount}
              onChange={(e) => setMaxDiscountAmount(e.target.value)}
            />
          </div>
        )}

        <div className="sm:col-span-2 flex items-center justify-between gap-3 rounded-lg border border-admin-line-soft bg-admin-bg-subtle p-3">
          <div>
            <Label htmlFor="disc-vat" className="text-xs font-semibold">
              Include VAT in discount
            </Label>
            <p className="text-xs text-muted-foreground mt-0.5">
              {includesVat
                ? "ON: Discount applies to the full gross total (VAT included). A 100% coupon makes the order 0.00."
                : "OFF: Discount applies to the net subtotal only. The customer still pays the VAT amount."}
            </p>
          </div>
          <Switch
            id="disc-vat"
            checked={includesVat}
            onCheckedChange={setIncludesVat}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="disc-total-uses">Max total uses (all users)</Label>
          <Input
            id="disc-total-uses"
            type="number"
            min="1"
            step="1"
            placeholder="Unlimited"
            value={maxTotalUses}
            onChange={(e) => setMaxTotalUses(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="disc-user-uses">Max uses per user</Label>
          <Input
            id="disc-user-uses"
            type="number"
            min="1"
            step="1"
            placeholder="Unlimited (enter 1 for one-time per user)"
            value={maxUsesPerUser}
            onChange={(e) => setMaxUsesPerUser(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="disc-start">Valid from (optional)</Label>
          <Input
            id="disc-start"
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="disc-end">Expires at (optional)</Label>
          <Input
            id="disc-end"
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="disc-min">Min order amount (optional)</Label>
          <Input
            id="disc-min"
            type="number"
            min="0"
            step="0.01"
            placeholder="No minimum"
            value={minOrderAmount}
            onChange={(e) => setMinOrderAmount(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg border border-admin-line-soft p-3">
          <Label htmlFor="disc-active" className="text-xs font-semibold">
            Active
          </Label>
          <Switch
            id="disc-active"
            checked={isActive}
            onCheckedChange={setIsActive}
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="disc-users">
            Restrict to specific user IDs{" "}
            <span className="font-normal text-muted-foreground">
              (comma-separated, leave blank for any user)
            </span>
          </Label>
          <Input
            id="disc-users"
            placeholder="e.g. user-uuid-1, user-uuid-2"
            value={restrictedUsersRaw}
            onChange={(e) => setRestrictedUsersRaw(e.target.value)}
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="disc-desc">Description / internal note</Label>
          <Input
            id="disc-desc"
            placeholder="e.g. Production testing 100% coupon or Student promo"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="size-4 animate-spin mr-1.5" />}
          {initial ? "Save changes" : "Create discount code"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function DiscountsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DiscountCode | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DiscountCode | null>(null);

  const { data: discounts = [], isLoading } = useDiscounts({
    search: search || undefined,
    status: status === "ALL" ? undefined : status,
  });
  const { mutate: remove } = useDeleteDiscount();

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (discount: DiscountCode) => {
    setEditing(discount);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-admin-ink">
            Discount Codes
          </h1>
          <p className="text-sm text-admin-ink-3 mt-1">
            Create percentage or fixed coupons with global/per-user usage caps,
            time windows, user targeting, and VAT inclusion control.
          </p>
        </div>
        <Can do="staff:write">
          <Button onClick={openCreate}>
            <Plus className="size-4 mr-1.5" />
            New discount code
          </Button>
        </Can>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by code or description…"
            className="pl-9"
          />
        </div>

        <div className="inline-flex rounded-lg border border-admin-line-soft bg-admin-bg-subtle p-1 gap-1">
          {["ALL", "ACTIVE", "INACTIVE", "EXPIRED"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatus(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                status === tab
                  ? "bg-white text-admin-ink shadow-xs"
                  : "text-admin-ink-3 hover:text-admin-ink"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-admin-line-soft bg-white overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-sm text-muted-foreground gap-2">
            <Loader2 className="size-4 animate-spin" />
            Loading discount codes…
          </div>
        ) : discounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center px-4">
            <Tag className="size-8 text-admin-ink-3 mb-2" />
            <p className="text-sm font-semibold text-admin-ink">
              No discount codes yet
            </p>
            <p className="text-xs text-admin-ink-3 mt-1">
              Create a 100% test coupon or promotional discount to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-admin-line-soft bg-admin-bg-subtle text-left text-xs font-semibold text-admin-ink-3">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">VAT Mode</th>
                  <th className="px-4 py-3">Usage</th>
                  <th className="px-4 py-3">Scope & Window</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-line-soft">
                {discounts.map((d) => {
                  const isExpired =
                    d.expiresAt && new Date(d.expiresAt) <= new Date();
                  return (
                    <tr key={d.id} className="hover:bg-admin-bg-subtle/40">
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-admin-ink">
                          {d.code}
                        </div>
                        {d.description && (
                          <div className="text-xs text-admin-ink-3 truncate max-w-[220px]">
                            {d.description}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {d.discountType === "PERCENTAGE"
                          ? `${d.discountValue}%`
                          : `${d.discountValue} ${d.currency ?? ""}`}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="text-xs">
                          {d.includesVat ? "Includes VAT" : "Subtotal only"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-admin-ink-2">
                        <div>
                          Total: {d.currentUses} / {d.maxTotalUses ?? "∞"}
                        </div>
                        <div className="text-admin-ink-3">
                          Per user: {d.maxUsesPerUser ?? "∞"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-admin-ink-2">
                        <div className="flex items-center gap-1">
                          <Users className="size-3.5 text-admin-ink-3" />
                          {d.restrictedUserIds.length > 0
                            ? `${d.restrictedUserIds.length} user(s)`
                            : "Any user"}
                        </div>
                        {d.expiresAt && (
                          <div className="text-admin-ink-3 mt-0.5">
                            Ends {new Date(d.expiresAt).toLocaleDateString()}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          tone={
                            !d.isActive || isExpired ? "neutral" : "success"
                          }
                        >
                          {isExpired
                            ? "Expired"
                            : d.isActive
                              ? "Active"
                              : "Inactive"}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Can do="staff:write">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              onClick={() => openEdit(d)}
                              aria-label={`Edit ${d.code}`}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              onClick={() => setPendingDelete(d)}
                              aria-label={`Delete ${d.code}`}
                            >
                              <Trash2 className="size-3.5 text-admin-danger" />
                            </Button>
                          </div>
                        </Can>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit ${editing.code}` : "Create discount code"}
            </DialogTitle>
            <DialogDescription>
              Configure percentage or fixed discounts, VAT inclusion, global and
              per-user usage limits, valid dates, and user restrictions.
            </DialogDescription>
          </DialogHeader>
          <DiscountFormDialog
            key={editing?.id ?? "new"}
            initial={editing}
            onClose={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={
          pendingDelete
            ? `Delete discount code ${pendingDelete.code}?`
            : "Delete discount code?"
        }
        description="Unused codes are permanently deleted. Codes with past redemptions are deactivated to preserve audit history."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (pendingDelete) {
            remove(pendingDelete.id);
            setPendingDelete(null);
          }
        }}
      />
    </div>
  );
}
