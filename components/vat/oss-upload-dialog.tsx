"use client";

import { useState } from "react";
import { AlertTriangle, Check, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { toast } from "react-hot-toast";
import {
  useInspectOssFile,
  usePreviewOssImport,
  useSaveOssRates,
} from "@/hooks/admin/use-vat";
import type {
  OssColumnMapping,
  OssFileInspection,
  OssImportPreview,
  OssSaveMode,
} from "@/types/vat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const NONE_COL = "__NONE__";

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function OssUploadDialog({
  open,
  onOpenChange,
  activeUsageCount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeUsageCount: number;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        {open && (
          <OssUploadWizard
            activeUsageCount={activeUsageCount}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function OssUploadWizard({
  activeUsageCount,
  onClose,
}: {
  activeUsageCount: number;
  onClose: () => void;
}) {
  const { mutateAsync: inspectAsync, isPending: isInspecting } = useInspectOssFile();
  const { mutateAsync: previewAsync, isPending: isPreviewing } = usePreviewOssImport();
  const { mutateAsync: saveAsync, isPending: isSaving } = useSaveOssRates();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fileBase64, setFileBase64] = useState<string>("");
  const [filename, setFilename] = useState<string>("");
  const [inspection, setInspection] = useState<OssFileInspection | null>(null);
  const [mapping, setMapping] = useState<OssColumnMapping | null>(null);
  const [preview, setPreview] = useState<OssImportPreview | null>(null);
  const [editedRateStrings, setEditedRateStrings] = useState<Record<string, string>>({});
  const [effectiveFrom, setEffectiveFrom] = useState<string>(
    new Date().toISOString().slice(0, 10),
  );
  const [mode, setMode] = useState<OssSaveMode>("NEW_VERSION");
  const [reason, setReason] = useState<string>("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("File exceeds the 2 MB upload limit.");
      e.target.value = "";
      return;
    }
    try {
      const b64 = await fileToBase64(file);
      setFileBase64(b64);
      setFilename(file.name);
      const result = await inspectAsync({ fileBase64: b64, filename: file.name });
      setInspection(result);
      setMapping(result.suggestedMapping);
      setStep(2);
    } catch {
      e.target.value = "";
    }
  };

  const handleReinspect = async (nextSheet?: string, nextHeaderRow?: number) => {
    if (!fileBase64 || !filename) return;
    try {
      const result = await inspectAsync({
        fileBase64,
        filename,
        sheetName: nextSheet ?? inspection?.activeSheet,
        headerRow: nextHeaderRow,
      });
      setInspection(result);
      setMapping(result.suggestedMapping);
    } catch {
      // Error toast already shown by mutation hook.
    }
  };

  const handlePreview = async () => {
    if (!fileBase64 || !filename || !mapping) return;
    try {
      const result = await previewAsync({ fileBase64, filename, mapping });
      setPreview(result);
      setEditedRateStrings(
        Object.fromEntries(Object.entries(result.rates).map(([k, v]) => [k, String(v)])),
      );
      if (result.detectedEffectiveFrom) {
        setEffectiveFrom(result.detectedEffectiveFrom);
      }
      setReason(`Imported TEDB rates from ${filename}`);
      setStep(3);
    } catch {
      // Error toast already shown by mutation hook.
    }
  };

  const parsedEditedRates: Record<string, number> = {};
  let allEditedValid = Boolean(effectiveFrom);
  if (preview) {
    for (const row of preview.diff) {
      const raw = (editedRateStrings[row.country] ?? "").trim().replace(",", ".");
      const n = raw === "" ? Number.NaN : Number(raw);
      if (!Number.isFinite(n) || n < 15 || n > 35) {
        allEditedValid = false;
      } else {
        parsedEditedRates[row.country] = Math.round(n * 100) / 100;
      }
    }
  }

  const handleSave = async () => {
    if (!allEditedValid) return;
    try {
      await saveAsync({
        rates: parsedEditedRates,
        effectiveFrom,
        mode,
        source: "UPLOAD",
        sourceFilename: filename,
        reason: reason.trim() || `Imported from ${filename}`,
      });
      onClose();
    } catch {
      // Error toast already shown by mutation hook.
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <FileSpreadsheet className="size-5 text-brand-blue" />
          Upload TEDB / EU VAT Rates Spreadsheet
        </DialogTitle>
        <DialogDescription>
          Upload any EC TEDB Excel (.xlsx) or CSV file and map its columns dynamically.
          Future format changes never require a developer update.
        </DialogDescription>
      </DialogHeader>

      {step === 1 && (
        <div className="space-y-4 py-4">
          <div className="rounded-xl border-2 border-dashed border-border bg-muted/30 p-8 text-center">
            <Upload className="mx-auto mb-3 size-8 text-muted-foreground" />
            <p className="text-sm font-semibold text-admin-ink">
              Select a .xlsx or .csv file exported from EC TEDB
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Supports multi-sheet workbooks, title rows, ISO2 / EL / country names, and % or decimal rates.
            </p>
            <div className="mt-4 flex justify-center">
              <Input
                type="file"
                accept=".xlsx,.csv,.txt"
                disabled={isInspecting}
                onChange={handleFileChange}
                className="max-w-xs cursor-pointer"
              />
            </div>
            {isInspecting && (
              <div className="mt-3 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="size-4 animate-spin text-brand-blue" />
                Inspecting spreadsheet structure…
              </div>
            )}
          </div>
        </div>
      )}

      {step === 2 && inspection && mapping && (
        <div className="space-y-4 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 p-3">
            <div className="text-xs">
              <span className="font-semibold text-admin-ink">{filename}</span>
              <span className="ml-2 text-muted-foreground">
                ({inspection.headers.length} columns detected)
              </span>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => setStep(1)}>
              Choose another file
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {inspection.sheets.length > 1 && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-admin-strong">Worksheet</Label>
                <Select
                  value={inspection.activeSheet}
                  onValueChange={(sheet) => handleReinspect(sheet, undefined)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {inspection.sheets.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-admin-strong">Header row #</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={mapping.headerRow}
                  onChange={(e) => {
                    const rowNum = Math.max(1, Number(e.target.value) || 1);
                    setMapping({ ...mapping, headerRow: rowNum });
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isInspecting}
                  onClick={() => handleReinspect(inspection.activeSheet, mapping.headerRow)}
                >
                  Reload headers
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-admin-strong">Country column *</Label>
              <Select
                value={String(mapping.countryCol)}
                onValueChange={(v) => setMapping({ ...mapping, countryCol: Number(v) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {inspection.headers.map((h, i) => (
                    <SelectItem key={i} value={String(i)}>
                      {h} (Col {i + 1})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-admin-strong">Standard VAT rate column *</Label>
              <Select
                value={String(mapping.rateCol)}
                onValueChange={(v) => setMapping({ ...mapping, rateCol: Number(v) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {inspection.headers.map((h, i) => (
                    <SelectItem key={i} value={String(i)}>
                      {h} (Col {i + 1})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-admin-strong">
                Rate type filter column (optional)
              </Label>
              <Select
                value={mapping.rateTypeCol != null ? String(mapping.rateTypeCol) : NONE_COL}
                onValueChange={(v) =>
                  setMapping({
                    ...mapping,
                    rateTypeCol: v === NONE_COL ? null : Number(v),
                    rateTypeValue: v === NONE_COL ? null : mapping.rateTypeValue || "Standard",
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_COL}>None (all rows are standard rates)</SelectItem>
                  {inspection.headers.map((h, i) => (
                    <SelectItem key={i} value={String(i)}>
                      {h} (Col {i + 1})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {mapping.rateTypeCol != null && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-admin-strong">
                  Keep rows containing
                </Label>
                <Input
                  value={mapping.rateTypeValue ?? ""}
                  placeholder="Standard"
                  onChange={(e) => setMapping({ ...mapping, rateTypeValue: e.target.value })}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-admin-strong">
                Effective date column (optional)
              </Label>
              <Select
                value={mapping.effectiveDateCol != null ? String(mapping.effectiveDateCol) : NONE_COL}
                onValueChange={(v) =>
                  setMapping({
                    ...mapping,
                    effectiveDateCol: v === NONE_COL ? null : Number(v),
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_COL}>None (pick date manually)</SelectItem>
                  {inspection.headers.map((h, i) => (
                    <SelectItem key={i} value={String(i)}>
                      {h} (Col {i + 1})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {inspection.sampleRows.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Sample rows from file</Label>
              <div className="max-h-44 overflow-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {inspection.headers.map((h, i) => (
                        <TableHead key={i} className="whitespace-nowrap text-xs">
                          {h}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inspection.sampleRows.slice(0, 5).map((row, rIdx) => (
                      <TableRow key={rIdx}>
                        {inspection.headers.map((_, cIdx) => (
                          <TableCell key={cIdx} className="whitespace-nowrap text-xs">
                            {row[cIdx] ?? ""}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" onClick={handlePreview} disabled={isPreviewing}>
              {isPreviewing && <Loader2 className="size-4 animate-spin" />}
              Preview parsed rates
            </Button>
          </DialogFooter>
        </div>
      )}

      {step === 3 && preview && (
        <div className="space-y-4 py-2">
          {preview.warnings.length > 0 && (
            <div role="note" className="mls-note mls-note-warn">
              <AlertTriangle aria-hidden="true" />
              <div className="space-y-1 text-xs">
                {preview.warnings.map((w, idx) => (
                  <p key={idx}>{w}</p>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-admin-strong">Effective from</Label>
              <Input
                type="date"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-admin-strong">Save mode</Label>
              <Select value={mode} onValueChange={(v) => setMode(v as OssSaveMode)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NEW_VERSION">
                    Add as new version (keeps old versions)
                  </SelectItem>
                  <SelectItem value="REPLACE_ACTIVE">
                    Replace active version in-place
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs font-semibold text-admin-strong">Reason / note</Label>
              <Input
                value={reason}
                placeholder="e.g. Q1 2027 TEDB rate update"
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </div>

          {mode === "REPLACE_ACTIVE" && activeUsageCount > 0 && (
            <div role="note" className="mls-note mls-note-info">
              <span className="text-xs">
                {activeUsageCount} past order(s) used the current version. Their frozen
                tax snapshots remain untouched, so replacing the active table is safe.
              </span>
            </div>
          )}

          <div className="max-h-60 overflow-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Country</TableHead>
                  <TableHead className="text-right">Current %</TableHead>
                  <TableHead className="text-right">New % (editable)</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {preview.diff.map((row) => {
                  const rawVal = editedRateStrings[row.country] ?? "";
                  const numVal = parsedEditedRates[row.country];
                  const invalid = numVal === undefined;
                  const changed = !invalid && row.previous !== numVal;
                  return (
                    <TableRow key={row.country}>
                      <TableCell className="text-xs font-medium">
                        <span className="font-mono font-bold">{row.country}</span> · {row.name}
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                        {row.previous != null ? `${row.previous}%` : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Input
                          type="text"
                          inputMode="decimal"
                          aria-invalid={invalid}
                          className="ml-auto h-7 w-20 text-right text-xs tabular-nums"
                          value={rawVal}
                          onChange={(e) =>
                            setEditedRateStrings((prev) => ({
                              ...prev,
                              [row.country]: e.target.value,
                            }))
                          }
                        />
                      </TableCell>
                      <TableCell>
                        {preview.missingCountries.includes(row.country) ? (
                          <Badge variant="warning">Pre-filled</Badge>
                        ) : changed ? (
                          <Badge variant="info">Changed</Badge>
                        ) : (
                          <Badge variant="neutral">Same</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setStep(2)}>
              Back to mapping
            </Button>
            <Button type="button" onClick={handleSave} disabled={!allEditedValid || isSaving}>
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              {mode === "REPLACE_ACTIVE" ? "Replace active rates" : "Publish new version"}
            </Button>
          </DialogFooter>
        </div>
      )}
    </>
  );
}
