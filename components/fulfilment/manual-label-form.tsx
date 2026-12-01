"use client";

import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FileText, FileUp, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Can } from "@/components/auth/can";
import { useUploadManualLabel } from "@/hooks/admin/use-fulfilment";
import { ALWAYS_MANUAL_SLUGS } from "@/lib/api/carriers/constants";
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
  const ownNetwork = Boolean(
    carrierSlug && ALWAYS_MANUAL_SLUGS.includes(carrierSlug),
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const {
    register,
    control,
    setValue,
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
          ...(values.notes ? { notes: values.notes } : {}),
        },
      },
      { onSuccess: onDone },
    );
  };

  return (
    <Can do="shipment:write" fallback="disable">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-lg border-2 border-brand-blue/30 p-4 space-y-4"
        noValidate
      >
        <h3 className="text-sm font-bold flex items-center gap-2">
          <FileUp className="h-4 w-4" />{" "}
          {isReplacement ? "Replace label and tracking" : "Label and tracking"}
        </h3>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">The label</legend>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={labelSource === "FILE"}
                onChange={() => setValue("labelSource", "FILE")}
              />
              Upload the PDF
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={labelSource === "LINK"}
                onChange={() => setValue("labelSource", "LINK")}
              />
              Paste a link
            </label>
            {ownNetwork && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={labelSource === "NONE"}
                  onChange={() => setValue("labelSource", "NONE")}
                />
                No label
              </label>
            )}
          </div>
          {ownNetwork && (
            <p className="text-xs text-muted-foreground">
              {carrierName} has no carrier system. A label is optional; you
              update the status yourself with Override status on the shipment.
            </p>
          )}
        </fieldset>

        {labelSource === "NONE" ? null : labelSource === "FILE" ? (
          <div className="space-y-1.5">
            <Label htmlFor="label-file">Label PDF (one file, max 5 MB)</Label>
            <input
              ref={fileInputRef}
              id="label-file"
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => validateAndPickFile(e.target.files?.[0] ?? null)}
            />
            {file ? (
              <div className="flex items-center justify-between gap-2 rounded-md border bg-muted/40 px-3 py-2.5 text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 shrink-0 text-brand-blue" />
                  <div className="min-w-0">
                    <p className="font-medium truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.size)} · PDF
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remove selected file"
                  onClick={() => {
                    setFile(null);
                    setFileError(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                >
                  <X className="h-4 w-4" />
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
                className={`flex flex-col items-center justify-center gap-1.5 rounded-md border-2 border-dashed px-4 py-6 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? "border-brand-blue bg-brand-blue/5"
                    : "border-border hover:border-brand-blue/60"
                }`}
              >
                <Upload className="h-5 w-5 text-muted-foreground" />
                <p className="text-sm font-medium">
                  Drop the label PDF here or click to browse
                </p>
                <p className="text-xs text-muted-foreground">
                  Stored securely in bucket storage and emailed to the customer
                  as an attachment.
                </p>
              </div>
            )}
            {fileError && (
              <p role="alert" className="text-xs text-destructive">
                {fileError}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="label-link">Label link</Label>
            <Input
              id="label-link"
              type="url"
              placeholder="https://"
              {...register("labelLink")}
            />
            {errors.labelLink && (
              <p role="alert" className="text-xs text-destructive">
                {errors.labelLink.message}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              The customer gets a download button. Use a link that opens without
              signing in to the carrier.
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="label-tracking">
            {ownNetwork ? "Tracking number" : "Carrier tracking number"}
          </Label>
          <Input
            id="label-tracking"
            placeholder={
              ownNetwork ? customTrackingNumber : "As printed on the label"
            }
            {...register("carrierTrackingNumber")}
          />
          {errors.carrierTrackingNumber && (
            <p role="alert" className="text-xs text-destructive">
              {errors.carrierTrackingNumber.message}
            </p>
          )}
          {ownNetwork && (
            <p className="text-xs text-muted-foreground">
              The shipment&apos;s own MLS number. Change it only if you use
              another reference.
            </p>
          )}
        </div>

        {!ownNetwork && (
          <div className="space-y-1.5">
            <Label htmlFor="label-tracking-url">
              Carrier tracking link (optional)
            </Label>
            <Input
              id="label-tracking-url"
              type="url"
              placeholder="https://"
              {...register("carrierTrackingUrl")}
            />
            {errors.carrierTrackingUrl && (
              <p role="alert" className="text-xs text-destructive">
                {errors.carrierTrackingUrl.message}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Shown to the customer next to the tracking number. MLS tracking
              works without it.
            </p>
          </div>
        )}

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">
            How the parcel leaves the customer
          </legend>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={handover === "DROPOFF"}
                onChange={() => setValue("handover", "DROPOFF")}
              />
              Customer drops it off
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={handover === "PICKUP"}
                onChange={() => setValue("handover", "PICKUP")}
              />
              I booked a courier pickup
            </label>
          </div>
        </fieldset>

        {handover === "PICKUP" && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="label-pickup-date">Pickup day</Label>
              <Input
                id="label-pickup-date"
                type="date"
                {...register("pickupDate")}
              />
              {errors.pickupDate && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.pickupDate.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="label-confirmation">
                Pickup confirmation (optional)
              </Label>
              <Input
                id="label-confirmation"
                {...register("pickupConfirmationCode")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="label-ready">Ready from</Label>
              <Input
                id="label-ready"
                type="time"
                {...register("pickupReadyTime")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="label-close">Until</Label>
              <Input
                id="label-close"
                type="time"
                {...register("pickupCloseTime")}
              />
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="label-service">
            Service booked (only if different)
          </Label>
          <Input
            id="label-service"
            placeholder={serviceName}
            {...register("serviceName")}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="label-notes">Internal notes (optional)</Label>
          <Textarea id="label-notes" rows={2} {...register("notes")} />
        </div>

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Upload className="mr-2 h-4 w-4" />
          )}
          {isReplacement
            ? "Replace label and email the customer"
            : labelSource === "NONE"
              ? "Mark as booked and email the customer"
              : "Save label and email the customer"}
        </Button>
      </form>
    </Can>
  );
}
