"use client";

import { useState, type ReactNode } from "react";
import { Eye, Loader2, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type ReasonVisibility =
  | "customer-email"
  | "customer-tracking"
  | "internal";

interface ReasonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  /** Label above the text box. */
  label: string;
  placeholder?: string;
  /** Refuse to confirm with an empty text box. */
  required?: boolean;
  maxLength?: number;
  confirmLabel: string;
  destructive?: boolean;
  isLoading?: boolean;
  /**
   * Optional visibility marker shown above the reason field per `Reference.dc.html`:
   * - `"customer-email"` — dashed yellow `.mls-note-cust` ("Emailed to the customer")
   * - `"customer-tracking"` — dashed yellow `.mls-note-cust` ("Changes the customer's tracking page")
   * - `"internal"` — blue `.mls-note-info` ("Internal only. The customer never sees this")
   */
  visibility?: ReasonVisibility;
  /** Optional custom copy inside the visibility note box. */
  visibilityNote?: ReactNode;
  /** Optional 44x44 icon badge rendered above the dialog title (`.dlg-ic`). */
  icon?: ReactNode;
  /** Extra controls shown between the text box and the buttons. */
  children?: ReactNode;
  onConfirm: (text: string) => void;
}

const VISIBILITY_DEFAULTS: Record<
  ReasonVisibility,
  { className: string; icon: typeof Mail; text: string }
> = {
  "customer-email": {
    className: "mls-note mls-note-cust",
    icon: Mail,
    text: "Emailed to the customer",
  },
  "customer-tracking": {
    className: "mls-note mls-note-cust",
    icon: Eye,
    text: "Changes the customer's tracking page",
  },
  internal: {
    className: "mls-note mls-note-info",
    icon: Lock,
    text: "Internal only. The customer never sees this",
  },
};

/**
 * A confirmation that asks for a reason or a note first. Used wherever the
 * server records why staff decided something (rejections, approvals, refund
 * requests), so every one of those reads and validates the same way.
 */
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  icon,
  destructive = false,
  ...formProps
}: ReasonDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          {icon && (
            <div
              className={cn(
                "mb-1 inline-flex size-11 items-center justify-center rounded-[14px]",
                destructive
                  ? "bg-danger-tint text-danger-fg"
                  : "bg-info-bg text-info-fg",
              )}
            >
              {icon}
            </div>
          )}
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription asChild>
            <div>{description}</div>
          </DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so every opening starts with an empty box
            and one decision's note never leaks into the next. */}
        <ReasonForm
          {...formProps}
          destructive={destructive}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ReasonForm({
  label,
  placeholder,
  required = false,
  maxLength = 500,
  confirmLabel,
  destructive = false,
  isLoading = false,
  visibility,
  visibilityNote,
  children,
  onConfirm,
  onCancel,
}: Omit<
  ReasonDialogProps,
  "open" | "onOpenChange" | "title" | "description" | "icon"
> & {
  onCancel: () => void;
}) {
  const [text, setText] = useState("");

  const trimmed = text.trim();
  const canConfirm = !isLoading && (!required || trimmed.length > 0);
  const visConfig = visibility ? VISIBILITY_DEFAULTS[visibility] : null;
  const VisIcon = visConfig?.icon;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (canConfirm) onConfirm(trimmed);
      }}
    >
      {visConfig && VisIcon && (
        <div className={visConfig.className}>
          <VisIcon aria-hidden="true" />
          <span>{visibilityNote ?? visConfig.text}</span>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="reason-dialog-text" className="text-[13px] font-semibold text-admin-strong">
          {label}
          {!required && (
            <span className="text-muted-foreground font-normal"> (optional)</span>
          )}
        </Label>
        <Textarea
          id="reason-dialog-text"
          value={text}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      {children}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant={destructive ? "destructive" : "default"}
          disabled={!canConfirm}
        >
          {isLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
          {confirmLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
