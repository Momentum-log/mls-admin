"use client";

import { useState } from "react";
import {
  Check,
  Globe,
  History,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import {
  useDeleteInactiveOssVersions,
  useDeleteOssRateVersion,
  useOssRates,
  useRevertOssRates,
  useSaveOssRates,
} from "@/hooks/admin/use-vat";
import type { OssRatesOverview, OssSaveMode } from "@/types/vat";
import { Can } from "@/components/auth/can";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { OssUploadDialog } from "./oss-upload-dialog";
import { ViuDoExportButton } from "./viu-do-export-button";

export function OssRatesTab() {
  const { data, isLoading, isError } = useOssRates();
  const [uploadOpen, setUploadOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
        <Loader2 className="size-5 animate-spin text-primary" />
        Loading EU OSS VAT rates…
      </div>
    );
  }

  if (isError || !data) {
    return (
      <p className="py-6 text-sm font-medium text-danger-fg">
        Could not load OSS VAT rates from the server.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <OssRatesEditor
        key={`${data.active.id}-${data.active.effectiveFrom}-${JSON.stringify(data.active.rates)}`}
        data={data}
        onOpenUpload={() => setUploadOpen(true)}
      />

      <OssVersionHistory data={data} />

      <OssUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        activeUsageCount={data.active.usageCount}
      />
    </div>
  );
}

function OssRatesEditor({
  data,
  onOpenUpload,
}: {
  data: OssRatesOverview;
  onOpenUpload: () => void;
}) {
  const { mutate: saveRates, isPending: isSaving } = useSaveOssRates();
  // Store editable values as strings so clearing a field does not snap to 0.
  const [rateStrings, setRateStrings] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      data.countries.map((c) => [c.code, String(data.active.rates[c.code] ?? c.standardRate)]),
    ),
  );
  const [effectiveFrom, setEffectiveFrom] = useState<string>(
    data.active.effectiveFrom.slice(0, 10),
  );
  const [mode, setMode] = useState<OssSaveMode>("NEW_VERSION");
  const [reason, setReason] = useState<string>("");

  const parsedRates: Record<string, number> = {};
  let allValid = Boolean(effectiveFrom);
  for (const c of data.countries) {
    const raw = (rateStrings[c.code] ?? "").trim().replace(",", ".");
    const num = raw === "" ? Number.NaN : Number(raw);
    if (!Number.isFinite(num) || num < 15 || num > 35) {
      allValid = false;
    } else {
      parsedRates[c.code] = Math.round(num * 100) / 100;
    }
  }

  const dirty =
    effectiveFrom !== data.active.effectiveFrom.slice(0, 10) ||
    data.countries.some((c) => parsedRates[c.code] !== data.active.rates[c.code]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Globe className="size-4 text-primary" />
          EU OSS Standard VAT Rates (v{data.active.version})
        </CardTitle>
        <CardDescription>
          26 EU Member States excluding Poland (art. 28f(3)). Used when a VAT matrix
          cell (e.g. R3 / R7 Private) is switched to <span className="font-mono font-semibold">OSS</span>.
        </CardDescription>
        <CardAction className="flex flex-wrap items-center gap-2">
          <Can do="shipment:read">
            <ViuDoExportButton />
          </Can>
          <Can do="staff:write" fallback="disable">
            <Button type="button" size="sm" onClick={onOpenUpload}>
              <Upload className="size-4" />
              Upload TEDB / CSV / XLSX
            </Button>
          </Can>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/30 p-3 text-xs">
          <Badge variant="success">Active v{data.active.version}</Badge>
          <span>
            Effective from: <strong>{data.active.effectiveFrom.slice(0, 10)}</strong>
          </span>
          <span>
            Source: <strong>{data.active.source}</strong>
            {data.active.sourceFilename ? ` (${data.active.sourceFilename})` : ""}
          </span>
          <span className="text-muted-foreground">
            Orders snapshotted: {data.active.usageCount}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
                <SelectItem value="NEW_VERSION">Add as new version</SelectItem>
                <SelectItem value="REPLACE_ACTIVE">Replace active version</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-admin-strong">Reason (optional)</Label>
            <Input
              value={reason}
              placeholder="e.g. Manual rate adjustment"
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {data.countries.map((c) => {
            const rawVal = rateStrings[c.code] ?? "";
            const numVal = parsedRates[c.code];
            const invalid = numVal === undefined;
            const changed = !invalid && numVal !== data.active.rates[c.code];
            return (
              <div
                key={c.code}
                className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 ${
                  invalid
                    ? "border-danger-fg bg-background"
                    : changed
                      ? "border-primary bg-admin-tint"
                      : "border-border bg-background"
                }`}
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold text-admin-ink">{c.code}</div>
                  <div className="truncate text-[11px] text-muted-foreground">{c.name}</div>
                </div>
                <div className="flex items-center gap-1">
                  <Input
                    type="text"
                    inputMode="decimal"
                    aria-label={`${c.name} standard VAT rate`}
                    aria-invalid={invalid}
                    className="h-7 w-16 px-1.5 text-right text-xs tabular-nums"
                    value={rawVal}
                    onChange={(e) =>
                      setRateStrings((prev) => ({ ...prev, [c.code]: e.target.value }))
                    }
                  />
                  <span className="text-xs text-muted-foreground">%</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3">
          {!allValid ? (
            <p className="text-xs font-medium text-danger-fg">
              Every country needs a valid standard VAT rate between 15% and 35% and an effective date.
            </p>
          ) : (
            <span />
          )}
          <Can do="staff:write" fallback="disable">
            <Button
              type="button"
              disabled={!dirty || !allValid || isSaving}
              onClick={() =>
                saveRates({
                  rates: parsedRates,
                  effectiveFrom,
                  mode,
                  source: "MANUAL",
                  reason: reason.trim() || undefined,
                })
              }
            >
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              {mode === "REPLACE_ACTIVE" ? "Replace active version" : "Save as new version"}
            </Button>
          </Can>
        </div>
      </CardContent>
    </Card>
  );
}

function OssVersionHistory({ data }: { data: OssRatesOverview }) {
  const { mutate: revert, isPending: isReverting } = useRevertOssRates();
  const { mutate: deleteOne, isPending: isDeleting } = useDeleteOssRateVersion();
  const { mutate: pruneInactive, isPending: isPruning } = useDeleteInactiveOssVersions();
  const [confirmDelete, setConfirmDelete] = useState<
    | { kind: "one"; id: string; version: number }
    | { kind: "all"; count: number }
    | null
  >(null);

  const inactiveCount = data.versions.filter((v) => !v.isActive).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <History className="size-4 text-primary" />
          OSS Rate Version History
        </CardTitle>
        <CardDescription>
          Historical orders keep their own frozen OSS tax snapshot, so inactive versions
          can be safely reverted or deleted without breaking past orders or VIU-DO exports.
        </CardDescription>
        {inactiveCount > 0 && (
          <CardAction>
            <Can do="staff:write" fallback="disable">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPruning}
                onClick={() => setConfirmDelete({ kind: "all", count: inactiveCount })}
              >
                {isPruning ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                Delete all old ({inactiveCount})
              </Button>
            </Can>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Version</TableHead>
              <TableHead>Effective from</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.versions.map((v) => (
              <TableRow key={v.id}>
                <TableCell className="font-mono text-xs font-bold">
                  v{v.version}{" "}
                  {v.isActive && <Badge variant="success" className="ml-1">Active</Badge>}
                </TableCell>
                <TableCell className="text-xs tabular-nums">
                  {v.effectiveFrom.slice(0, 10)}
                </TableCell>
                <TableCell className="text-xs">
                  {v.source}
                  {v.sourceFilename ? ` · ${v.sourceFilename}` : ""}
                </TableCell>
                <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                  {v.reason ?? "—"}
                </TableCell>
                <TableCell className="text-right">
                  {v.isActive ? (
                    <span className="text-xs text-muted-foreground">Protected (active)</span>
                  ) : (
                    <div className="flex justify-end gap-1.5">
                      <Can do="staff:write" fallback="disable">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isReverting}
                          onClick={() =>
                            revert({ id: v.id, reason: `Reverted to OSS v${v.version}` })
                          }
                        >
                          <RotateCcw className="size-3.5" />
                          Revert
                        </Button>
                      </Can>
                      <Can do="staff:write" fallback="disable">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete OSS version v${v.version}`}
                          disabled={isDeleting}
                          onClick={() =>
                            setConfirmDelete({ kind: "one", id: v.id, version: v.version })
                          }
                        >
                          <Trash2 className="size-3.5 text-danger-fg" />
                        </Button>
                      </Can>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <ConfirmDialog
        open={confirmDelete !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
        title={
          confirmDelete?.kind === "all"
            ? `Delete ${confirmDelete.count} old OSS version(s)?`
            : `Delete OSS version v${confirmDelete?.version ?? ""}?`
        }
        description="The active version stays protected and past orders keep their frozen OSS tax snapshots, but deleted versions cannot be reverted to later."
        confirmLabel="Delete"
        destructive
        isLoading={isDeleting || isPruning}
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.kind === "all") {
            pruneInactive(undefined, { onSettled: () => setConfirmDelete(null) });
          } else {
            deleteOne(confirmDelete.id, { onSettled: () => setConfirmDelete(null) });
          }
        }}
      />
    </Card>
  );
}
