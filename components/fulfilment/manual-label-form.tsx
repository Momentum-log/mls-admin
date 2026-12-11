"use client";

import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Eye,
  FileText,
  FileUp,
  Link2,
  Loader2,
  Send,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Can } from "@/components/auth/can";
import { useUploadManualLabel } from "@/hooks/admin/use-fulfilment";
import { useCarriers } from "@/hooks/carriers/use-carriers";
import { ALWAYS_MANUAL_SLUGS } from "@/lib/api/carriers/constants";
import { cn } from "@/lib/utils";
import { formatFileSize, readFileAsBase64 } from "./format";

const MAX_BYTES = 5 * 1024 * 1024;

const isHttpsUrl = (value: string) => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

const manualLabelFormSchema = z
  .object({
    labelSource: z.enum(["FILE", "LINK", "NONE"]),
    labelLink: z.string().trim(),
    carrierTrackingNumber: z.string().trim(),
    carrierTrackingUrl: z.string().trim(),
    handover: z.enum(["PICKUP", "DROPOFF"]),
    pickupDate: z.string(),
    pickupReadyTime: z.string(),
    pickupCloseTime: z.string(),
    pickupConfirmationCode: z.string().trim(),
    serviceName: z.string().trim(),
    notes: z.string().trim(),
  })
  .superRefine((val, ctx) => {
    if (val.labelSource === "LINK" && !isHttpsUrl(val.labelLink)) {
      ctx.addIssue({
        code: "custom",
        path: ["labelLink"],
        message: "Paste the label link (it must start with https://).",
      });
    }
    if (
      val.carrierTrackingNumber &&
      !/^[A-Za-z0-9-]{3,64}$/.test(val.carrierTrackingNumber)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["carrierTrackingNumber"],
        message: "Letters, digits and dashes only (3 to 64 characters).",
      });
    }
    if (val.carrierTrackingUrl && !isHttpsUrl(val.carrierTrackingUrl)) {
      ctx.addIssue({
        code: "custom",
        path: ["carrierTrackingUrl"],
        message: "The tracking link must start with https://.",
      });
    }
    if (val.handover === "PICKUP" && !val.pickupDate) {
      ctx.addIssue({
        code: "custom",
        path: ["pickupDate"],
        message: "Enter the day the courier will collect.",
      });
    }
  });

type FormValues = z.infer<typeof manualLabelFormSchema>;

export interface ManualLabelFormProps {
  shipmentId: string;
  customTrackingNumber: string;
  carrierName: string;
  carrierSlug?: string;
  serviceName: string;
  isReplacement?: boolean;
  defaults?: {
    carrierTrackingNumber?: string | null;
    carrierTrackingUrl?: string | null;
    handover?: "PICKUP" | "DROPOFF";
    pickupDate?: string | null;
    pickupReadyTime?: string | null;
    pickupCloseTime?: string | null;
    pickupConfirmationCode?: string | null;
  };
  onDone: () => void;
}

/**
 * Zod + react-hook-form manual label uploader supporting drag-and-drop PDF upload,
 * external HTTPS links, and Momentum no-label fulfilment (initial or replacement).
 */
export function ManualLabelForm({
  shipmentId,
  customTrackingNumber,
  carrierName,
  carrierSlug,
  serviceName,
  isReplacement = false,
  defaults,
  onDone,
}: ManualLabelFormProps) {
  const { mutate: upload, isPending } = useUploadManualLabel();
  const { data: carriers = [] } = useCarriers();
  const [overrideEnabled, setOverrideEnabled] = useState(false);
  const [overrideCarrierId, setOverrideCarrierId] = useState<string>("");
  const [overrideCarrierPrice, setOverrideCarrierPrice] = useState<string>("");

  const selectedOverrideCarrier = overrideEnabled
    ? carriers.find((c) => c.id === overrideCarrierId)
    : undefined;
  const effectiveCarrierSlug = selectedOverrideCarrier?.slug ?? carrierSlug;
  const ownNetwork = Boolean(
    effectiveCarrierSlug && ALWAYS_MANUAL_SLUGS.includes(effectiveCarrierSlug),
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const {
    register,
    control,
    setValue,
    getValues,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(manualLabelFormSchema),
    defaultValues: {
      labelSource: ownNetwork ? "NONE" : "FILE",
      labelLink: "",
      carrierTrackingNumber:
        defaults?.carrierTrackingNumber ??
        (ownNetwork ? customTrackingNumber : ""),
      carrierTrackingUrl: defaults?.carrierTrackingUrl ?? "",
      handover: defaults?.handover ?? "DROPOFF",
      pickupDate: defaults?.pickupDate ?? "",
      pickupReadyTime: defaults?.pickupReadyTime ?? "",
      pickupCloseTime: defaults?.pickupCloseTime ?? "",
      pickupConfirmationCode: defaults?.pickupConfirmationCode ?? "",
      serviceName: "",
      notes: "",
    },
  });

  const labelSource = useWatch({ control, name: "labelSource" });
  const handover = useWatch({ control, name: "handover" });

  const validateAndPickFile = (candidate: File | null) => {
    setFileError(null);
    if (!candidate) {
      setFile(null);
      return;
    }
    if (
      candidate.type &&
      candidate.type !== "application/pdf" &&
      !candidate.name.toLowerCase().endsWith(".pdf")
    ) {
      setFileError("The label must be a PDF file.");
      setFile(null);
      return;
    }
    if (candidate.size === 0) {
      setFileError("The selected file is empty.");
      setFile(null);
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setFileError("The label must be 5 MB or smaller.");
      setFile(null);
      return;
    }
    setFile(candidate);
  };

  const onSubmit = async (values: FormValues) => {
    setFileError(null);

    if (!ownNetwork && !values.carrierTrackingNumber) {
      setError("carrierTrackingNumber", {
        type: "manual",
        message: "Enter the carrier's tracking number.",
      });
      return;
    }

    let labelPayload: { labelPdfBase64?: string; labelUrl?: string } = {};
    if (values.labelSource === "FILE") {
      if (!file) {
        setFileError("Choose the label PDF you downloaded from the carrier.");
        return;
      }
      try {
        labelPayload = { labelPdfBase64: await readFileAsBase64(file) };
      } catch {
        setFileError("Could not read the selected PDF file. Please try again.");
        return;
      }
    } else if (values.labelSource === "LINK") {
      labelPayload = { labelUrl: values.labelLink };
    }

    upload(
      {
        shipmentId,
        payload: {
          ...labelPayload,
          ...(values.carrierTrackingNumber
            ? { carrierTrackingNumber: values.carrierTrackingNumber }
            : {}),
          ...(values.carrierTrackingUrl
            ? { carrierTrackingUrl: values.carrierTrackingUrl }
            : {}),
          handover: values.handover,
          ...(values.handover === "PICKUP"
            ? {
                pickupDate: values.pickupDate,
                ...(values.pickupReadyTime
                  ? { pickupReadyTime: values.pickupReadyTime }
                  : {}),
                ...(values.pickupCloseTime
                  ? { pickupCloseTime: values.pickupCloseTime }
                  : {}),
                ...(values.pickupConfirmationCode
                  ? { pickupConfirmationCode: values.pickupConfirmationCode }
                  : {}),
              }
            : {}),
          ...(values.serviceName ? { serviceName: values.serviceName } : {}),
          ...(overrideEnabled && overrideCarrierId
            ? { overrideCarrierId }
            : {}),
          ...(overrideEnabled &&
          overrideCarrierPrice.trim() !== "" &&
          Number.isFinite(Number(overrideCarrierPrice)) &&
          Number(overrideCarrierPrice) >= 0
            ? { overrideCarrierPrice: Number(overrideCarrierPrice) }
            : {}),
          ...(values.notes ? { notes: values.notes } : {}),
        },
      },
      { onSuccess: onDone },
    );
  };

  return (
    <Can do="shipment:write" fallback="disable">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle>
              <FileUp className="size-4 text-primary" />
              {isReplacement
                ? "Replace label and tracking"
                : "Label and tracking"}
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Optional Carrier & Rate Override */}
            <div className="rounded-lg border border-admin-line-soft bg-admin-bg-subtle p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <Label
                    htmlFor="override-carrier-toggle"
                    className="text-[13px] font-semibold text-admin-strong"
                  >
                    Change fulfilling carrier / rate
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Optional — switch the carrier used to book this label (e.g.
                    booked with FedEx instead of {carrierName}). Tracking will
                    automatically use the selected carrier.
                  </p>
                </div>
                <Switch
                  id="override-carrier-toggle"
                  checked={overrideEnabled}
                  onCheckedChange={(checked) => {
                    setOverrideEnabled(checked);
                    if (!checked) {
                      setOverrideCarrierId("");
                      setOverrideCarrierPrice("");
                      const originalOwnNetwork = Boolean(
                        carrierSlug && ALWAYS_MANUAL_SLUGS.includes(carrierSlug),
                      );
                      if (!originalOwnNetwork) {
                        if (getValues("labelSource") === "NONE") {
                          setValue("labelSource", "FILE");
                        }
                        if (
                          getValues("carrierTrackingNumber") ===
                          customTrackingNumber
                        ) {
                          setValue("carrierTrackingNumber", "");
                        }
                      }
                    } else if (!overrideCarrierId) {
                      const current = carriers.find(
                        (c) => c.slug === carrierSlug,
                      );
                      if (current) setOverrideCarrierId(current.id);
                    }
                  }}
                />
              </div>

              {overrideEnabled && (
                <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="override-carrier-select"
                      className="text-xs font-semibold text-admin-strong"
                    >
                      Fulfilling carrier
                    </Label>
                    <Select
                      value={overrideCarrierId}
                      onValueChange={(nextId) => {
                        setOverrideCarrierId(nextId);
                        const chosen = carriers.find((c) => c.id === nextId);
                        if (chosen && !ALWAYS_MANUAL_SLUGS.includes(chosen.slug)) {
                          if (labelSource === "NONE") {
                            setValue("labelSource", "FILE");
                          }
                          if (
                            getValues("carrierTrackingNumber") ===
                            customTrackingNumber
                          ) {
                            setValue("carrierTrackingNumber", "");
                          }
                        }
                      }}
                    >
                      <SelectTrigger id="override-carrier-select">
                        <SelectValue placeholder="Select carrier" />
                      </SelectTrigger>
                      <SelectContent>
                        {carriers.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="override-carrier-price"
                      className="text-xs font-semibold text-admin-strong"
                    >
                      Actual carrier rate paid{" "}
                      <span className="font-normal text-muted-foreground">
                        (optional)
                      </span>
                    </Label>
                    <Input
                      id="override-carrier-price"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="e.g. 145.50"
                      value={overrideCarrierPrice}
                      onChange={(e) => setOverrideCarrierPrice(e.target.value)}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Optional — recorded for internal cost auditing. Does not
                      change the customer&apos;s invoice.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Label Source Tabs */}
            <div className="space-y-2">
              <div
                className="inline-flex flex-wrap gap-1 rounded-xl bg-muted p-1"
                role="tablist"
                aria-label="Label source"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={labelSource === "FILE"}
                  onClick={() => setValue("labelSource", "FILE")}
                  className={cn(
                    "inline-flex h-[34px] items-center gap-1.5 rounded-[9px] px-3 text-[13px] font-semibold transition-colors",
                    labelSource === "FILE"
                      ? "bg-card text-primary shadow-xs"
                      : "text-admin-strong hover:text-admin-ink",
                  )}
                >
                  <Upload className="size-3.5" />
                  Upload PDF
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={labelSource === "LINK"}
                  onClick={() => setValue("labelSource", "LINK")}
                  className={cn(
                    "inline-flex h-[34px] items-center gap-1.5 rounded-[9px] px-3 text-[13px] font-semibold transition-colors",
                    labelSource === "LINK"
                      ? "bg-card text-primary shadow-xs"
                      : "text-admin-strong hover:text-admin-ink",
                  )}
                >
                  <Link2 className="size-3.5" />
                  Paste a link
                </button>
                {ownNetwork && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={labelSource === "NONE"}
                    onClick={() => setValue("labelSource", "NONE")}
                    className={cn(
                      "inline-flex h-[34px] items-center gap-1.5 rounded-[9px] px-3 text-[13px] font-semibold transition-colors",
                      labelSource === "NONE"
                        ? "bg-card text-primary shadow-xs"
                        : "text-admin-strong hover:text-admin-ink",
                    )}
                  >
                    No label
                  </button>
                )}
              </div>

              {ownNetwork && (
                <p className="text-xs text-muted-foreground">
                  {selectedOverrideCarrier?.name ?? carrierName} has no carrier
                  system. A label is optional; you update the status yourself
                  with Override status on the shipment.
                </p>
              )}
            </div>

            {labelSource === "NONE" ? null : labelSource === "FILE" ? (
              <div className="space-y-1.5">
                <Label
                  htmlFor="label-file"
                  className="text-[13px] font-semibold text-admin-strong"
                >
                  Label PDF (one file, max 5 MB)
                </Label>
                <input
                  ref={fileInputRef}
                  id="label-file"
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) =>
                    validateAndPickFile(e.target.files?.[0] ?? null)
                  }
                />
                {file ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/40 bg-admin-tint px-3.5 py-2.5 text-sm">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="size-5 shrink-0 text-primary" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-admin-ink">
                          {file.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(file.size)} · PDF
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Remove selected file"
                      onClick={() => {
                        setFile(null);
                        setFileError(null);
                        if (fileInputRef.current)
                          fileInputRef.current.value = "";
                      }}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      validateAndPickFile(e.dataTransfer.files?.[0] ?? null);
                    }}
                    className={cn(
                      "mls-field flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[14px] px-4 py-6 text-center transition-colors",
                      isDragging ? "bg-admin-tint" : "hover:bg-admin-tint/40",
                    )}
                  >
                    <Upload className="size-5 text-primary" />
                    <p className="text-sm font-bold text-admin-ink">
                      Drop the label PDF or browse
                    </p>
                    <p className="text-xs text-muted-foreground">
                      PDF up to 5 MB · emailed to the customer as an attachment
                    </p>
                  </div>
                )}
                {fileError && (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {fileError}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label
                  htmlFor="label-link"
                  className="text-[13px] font-semibold text-admin-strong"
                >
                  Label link
                </Label>
                <Input
                  id="label-link"
                  type="url"
                  placeholder="https://"
                  aria-invalid={!!errors.labelLink}
                  {...register("labelLink")}
                />
                {errors.labelLink && (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {errors.labelLink.message}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  The customer gets a download button. Use a link that opens
                  without signing in to the carrier.
                </p>
              </div>
            )}

            {/* Tracking fields */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="label-tracking"
                  className="text-[13px] font-semibold text-admin-strong"
                >
                  {ownNetwork ? "Tracking number" : "Carrier tracking number"}
                </Label>
                <Input
                  id="label-tracking"
                  placeholder={
                    ownNetwork
                      ? customTrackingNumber
                      : "As shown by the carrier"
                  }
                  aria-invalid={!!errors.carrierTrackingNumber}
                  {...register("carrierTrackingNumber")}
                />
                {errors.carrierTrackingNumber && (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {errors.carrierTrackingNumber.message}
                  </p>
                )}
                {ownNetwork && (
                  <p className="text-xs text-muted-foreground">
                    The shipment&apos;s own MLS number. Change only if using
                    another reference.
                  </p>
                )}
              </div>

              {!ownNetwork && (
                <div className="space-y-1.5">
                  <Label
                    htmlFor="label-tracking-url"
                    className="text-[13px] font-semibold text-admin-strong"
                  >
                    Tracking link{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </Label>
                  <Input
                    id="label-tracking-url"
                    type="url"
                    placeholder="https://"
                    aria-invalid={!!errors.carrierTrackingUrl}
                    {...register("carrierTrackingUrl")}
                  />
                  {errors.carrierTrackingUrl && (
                    <p role="alert" className="text-xs font-medium text-danger">
                      {errors.carrierTrackingUrl.message}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Handover selection */}
            <fieldset className="space-y-2.5 border-0 p-0">
              <legend className="text-[13px] font-semibold text-admin-strong">
                How the parcel leaves the customer
              </legend>
              <div className="inline-flex flex-wrap gap-1 rounded-xl bg-muted p-1">
                <button
                  type="button"
                  aria-pressed={handover === "DROPOFF"}
                  onClick={() => setValue("handover", "DROPOFF")}
                  className={cn(
                    "inline-flex h-[34px] items-center rounded-[9px] px-3 text-[13px] font-semibold transition-colors",
                    handover === "DROPOFF"
                      ? "bg-card text-primary shadow-xs"
                      : "text-admin-strong hover:text-admin-ink",
                  )}
                >
                  Customer drops it off
                </button>
                <button
                  type="button"
                  aria-pressed={handover === "PICKUP"}
                  onClick={() => setValue("handover", "PICKUP")}
                  className={cn(
                    "inline-flex h-[34px] items-center rounded-[9px] px-3 text-[13px] font-semibold transition-colors",
                    handover === "PICKUP"
                      ? "bg-card text-primary shadow-xs"
                      : "text-admin-strong hover:text-admin-ink",
                  )}
                >
                  I booked a courier pickup
                </button>
              </div>
            </fieldset>

            {handover === "PICKUP" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="label-pickup-date"
                    className="text-[13px] font-semibold text-admin-strong"
                  >
                    Pickup day
                  </Label>
                  <Input
                    id="label-pickup-date"
                    type="date"
                    aria-invalid={!!errors.pickupDate}
                    {...register("pickupDate")}
                  />
                  {errors.pickupDate && (
                    <p role="alert" className="text-xs font-medium text-danger">
                      {errors.pickupDate.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="label-confirmation"
                    className="text-[13px] font-semibold text-admin-strong"
                  >
                    Confirmation #{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </Label>
                  <Input
                    id="label-confirmation"
                    placeholder="From the carrier"
                    {...register("pickupConfirmationCode")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="label-ready"
                    className="text-[13px] font-semibold text-admin-strong"
                  >
                    Ready from
                  </Label>
                  <Input
                    id="label-ready"
                    type="time"
                    {...register("pickupReadyTime")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="label-close"
                    className="text-[13px] font-semibold text-admin-strong"
                  >
                    Until
                  </Label>
                  <Input
                    id="label-close"
                    type="time"
                    {...register("pickupCloseTime")}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="label-service"
                  className="text-[13px] font-semibold text-admin-strong"
                >
                  Service booked{" "}
                  <span className="font-normal text-muted-foreground">
                    (if different)
                  </span>
                </Label>
                <Input
                  id="label-service"
                  placeholder={serviceName}
                  {...register("serviceName")}
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="label-notes"
                  className="text-[13px] font-semibold text-admin-strong"
                >
                  Internal notes{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </Label>
                <Textarea
                  id="label-notes"
                  rows={1}
                  placeholder="Not shown to the customer"
                  {...register("notes")}
                />
              </div>
            </div>

            <div className="mls-note mls-note-cust">
              <Eye />
              <span>
                <strong>Saving emails the customer</strong> their{" "}
                {labelSource === "NONE" ? "booking confirmation" : "label"}
                {handover === "PICKUP" ? " and pickup details" : ""}, and turns
                tracking on for{" "}
                <span className="font-mono font-bold">
                  {customTrackingNumber}
                </span>
                .
              </span>
            </div>

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              {isReplacement
                ? "Replace label and email customer"
                : labelSource === "NONE"
                  ? "Mark as booked and email customer"
                  : "Save and email customer"}
            </Button>
          </CardContent>
        </Card>
      </form>
    </Can>
  );
}
