"use client";

import { useState } from "react";
import { useOverrideStatus } from "@/hooks/shipments/use-shipments";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  AlertTriangle,
  Check,
  Eye,
  PencilLine,
} from "lucide-react";
import {
  getShipmentStatusMeta,
  getShipmentStatusOptions,
  isMultiLegStatus,
} from "@/lib/shipment-status";

/**
 * Props for the Override Status Modal.
 */
interface OverrideStatusModalProps {
  /** UUID of the shipment to update. */
  shipmentId: string | null;
  /** Optional tracking number shown in the header. */
  trackingNumber?: string;
  /** Current status of the shipment (used for display context). */
  currentStatus: string;
  /** Current carrier sync toggle state. */
  currentSync: boolean;
  /** Whether the dialog is open. */
  isOpen: boolean;
  /** Callback to close the dialog. */
  onClose: () => void;
  /**
   * Whether this shipment is hub-routed. When false, the multi-leg states are
   * hidden — forcing one onto a single-leg shipment strands it in a state the
   * ops queue filters out and never surfaces.
   */
  isMultiLeg?: boolean;
}

/**
 * Modal dialog for manually overriding a shipment's lifecycle status.
 *
 * Features:
 * - Full status selection with human-readable descriptions.
 * - Carrier sync toggle to stop/allow automated carrier tracking updates.
 * - Notification toggle to control whether the user is emailed about the change.
 * - Customer-visible dashed yellow preview note + terminal status warning.
 */
export function OverrideStatusModal({
  shipmentId,
  trackingNumber,
  currentStatus,
  currentSync,
  isOpen,
  onClose,
  isMultiLeg = false,
}: OverrideStatusModalProps) {
  const [status, setStatus] = useState(currentStatus);
  const [trackingSyncEnabled, setTrackingSyncEnabled] = useState(currentSync);
  const [notify, setNotify] = useState(true);
  const [note, setNote] = useState("");
  const [location, setLocation] = useState("");
  const { mutate: overrideStatus, isPending } = useOverrideStatus();

  /**
   * Multi-leg states stay available when the shipment is already in one, so a
   * shipment that reached the hub can still be corrected by hand.
   */
  const statusOptions = getShipmentStatusOptions(
    isMultiLeg || isMultiLegStatus(currentStatus),
  );

  /**
   * Reset form state whenever the dialog opens with new values. Done during
   * render (React's "adjust state when a prop changes" pattern) rather than in
   * an effect, so the first open frame already shows the right values.
   */
  const openedWith = isOpen ? `${shipmentId}|${currentStatus}|${currentSync}` : null;
  const [lastOpenedWith, setLastOpenedWith] = useState(openedWith);
  if (openedWith !== lastOpenedWith) {
    setLastOpenedWith(openedWith);
    if (isOpen) {
      setStatus(currentStatus);
      setTrackingSyncEnabled(currentSync);
      setNotify(true);
      setNote("");
      setLocation("");
    }
  }

  const selectedMeta = getShipmentStatusMeta(status);
  // The four failure states carry the destructive badge variant; COMPLETED is
  // terminal too but is not a bad outcome, so it gets no warning.
  const isDestructive = selectedMeta.variant === "destructive";
  const hasChanged = status !== currentStatus;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipmentId) return;

    overrideStatus(
      {
        shipmentId,
        data: {
          status,
          manualOverride: true,
          trackingSyncEnabled,
          notify,
          ...(note.trim() ? { note: note.trim() } : {}),
          ...(location.trim() ? { location: location.trim() } : {}),
        },
      },
      {
        onSuccess: () => {
          onClose();
        },
      },
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="gap-3">
          <div className="inline-flex size-11 items-center justify-center rounded-[14px] bg-info-bg text-info-fg">
            <PencilLine className="size-5" />
          </div>
          <div className="space-y-1">
            <DialogTitle className="text-[19px] leading-[26px] font-bold text-admin-ink">
              Override status
              {trackingNumber ? (
                <span className="ml-1.5 font-mono text-base font-semibold text-admin-subtle">
                  · {trackingNumber}
                </span>
              ) : null}
            </DialogTitle>
            <DialogDescription>
              Force this shipment into a new status and log the change in the audit trail.
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Current Status */}
          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-sm">
            <span className="font-medium text-admin-subtle">Current status</span>
            <StatusBadge status={currentStatus} small />
          </div>

          {/* New Status Selection */}
          <div className="space-y-1.5">
            <Label htmlFor="status-select" className="text-[13px] font-semibold text-admin-strong">
              New status
            </Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="status-select" className="w-full">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent
                position="popper"
                className="max-h-72 w-(--radix-select-trigger-width) bg-card"
              >
                {statusOptions.map((s) => (
                  <SelectItem
                    key={s.value}
                    value={s.value}
                    description={s.description}
                    className="items-start"
                  >
                    <span className="font-semibold">{s.label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Location & Customer Note */}
          <div className="space-y-1.5">
            <Label htmlFor="status-location" className="text-[13px] font-semibold text-admin-strong">
              Location <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="status-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City or facility (e.g. Łódź hub)"
              maxLength={120}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="status-note" className="text-[13px] font-semibold text-admin-strong">
              Note for the customer <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="status-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Shown on their tracking page"
              maxLength={500}
              rows={2}
            />
          </div>

          {/* Toggles */}
          <div className="space-y-2.5 rounded-xl border border-border bg-card p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <Label
                  htmlFor="sync-toggle"
                  className="cursor-pointer text-[13px] font-semibold text-admin-strong"
                >
                  Keep carrier tracking sync on
                </Label>
                <p className="text-xs text-muted-foreground">
                  When off, automated carrier updates are ignored.
                </p>
              </div>
              <Switch
                id="sync-toggle"
                checked={trackingSyncEnabled}
                onCheckedChange={setTrackingSyncEnabled}
              />
            </div>

            <div className="border-t border-admin-line-soft pt-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="notify-toggle"
                    className="cursor-pointer text-[13px] font-semibold text-admin-strong"
                  >
                    Email the customer
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Send an email notification about this status change.
                  </p>
                </div>
                <Switch
                  id="notify-toggle"
                  checked={notify}
                  onCheckedChange={setNotify}
                />
              </div>
            </div>
          </div>

          {/* Destructive warning */}
          {isDestructive && hasChanged && (
            <div className="mls-note mls-note-danger">
              <AlertTriangle />
              <span>
                Setting status to <strong>{selectedMeta.label}</strong> is a
                terminal action. Carrier sync will be disabled automatically.
              </span>
            </div>
          )}

          {/* Customer-visible preview */}
          <div className="mls-note mls-note-cust">
            <Eye />
            <span>
              <strong>Customer sees:</strong> &ldquo;{selectedMeta.label}&rdquo; on
              their tracking page
              {notify ? " and gets an email." : "; no email is sent."}
            </span>
          </div>

          <DialogFooter className="pt-1">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending || !hasChanged}
              variant={isDestructive ? "destructive" : "default"}
            >
              <Check className="size-4" />
              {isPending ? "Applying…" : "Apply override"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
