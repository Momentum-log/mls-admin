"use client";

import { useState } from "react";
import { usePublishVatMatrix } from "@/hooks/admin/use-vat";
import { Can } from "@/components/auth/can";
import { ReasonDialog } from "@/components/admin/reason-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Clock, FileText, GitBranch, Pencil, Plus, Upload, X } from "lucide-react";
import {
  CLIENT_TYPES,
  CLIENT_TYPE_LABEL,
  ROUTE_LABEL,
  ROUTE_TYPES,
  VAT_CODES,
  VAT_CODE_LABEL,
  type ClientType,
  type RouteType,
  type TransitLane,
  type VatCell,
  type VatCode,
  type VatMatrixContent,
} from "@/types/vat";
import { diffMatrix } from "./matrix-diff";

const NO_TRANSIT = "none";

function vatCodeBadgeVariant(
  code: VatCode,
): "info" | "success" | "violet" | "neutral" | "warning" {
  switch (code) {
    case "23":
      return "info";
    case "0":
      return "success";
    case "RC":
      return "violet";
    case "NP_REVIEW":
      return "warning";
    default:
      return "neutral";
  }
}

function CodeSelect({
  value,
  onChange,
  label,
  includeNone = false,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  includeNone?: boolean;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} size="sm" className="w-full text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {includeNone && <SelectItem value={NO_TRANSIT}>Same as above</SelectItem>}
        {VAT_CODES.map((code) => (
          <SelectItem key={code} value={code}>
            {code} · {VAT_CODE_LABEL[code]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function MatrixCell({
  route,
  client,
  cell,
  changed,
  onChange,
}: {
  route: RouteType;
  client: ClientType;
  cell: VatCell;
  changed: boolean;
  onChange: (cell: VatCell) => void;
}) {
  const name = `${ROUTE_LABEL[route]}, ${CLIENT_TYPE_LABEL[client]}`;
  // The transit variant only matters for a Polish business on a route that
  // crosses the EU border; other cells show it only if one is already set.
  const showTransit = Boolean(cell.transitCode) || (route === "R5" && client === "PL_B2B");

  return (
    <div
      className={cn(
        "min-w-[160px] space-y-2 rounded-xl p-2 transition-colors",
        changed && "border border-dashed border-brand-yellow bg-warning-bg/35",
      )}
    >
      <div className="flex items-center justify-between gap-1.5">
        <Badge variant={vatCodeBadgeVariant(cell.code)}>{cell.code}</Badge>
        {cell.accountantPending && (
          <span
            title="Accountant pending"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-warning-fg"
          >
            <Clock className="size-3" />
          </span>
        )}
      </div>
      <CodeSelect
        label={`VAT code, ${name}`}
        value={cell.code}
        onChange={(code) => onChange({ ...cell, code: code as VatCode })}
      />
      {showTransit && (
        <div className="space-y-1">
          <span className="block text-[10px] font-semibold tracking-wide uppercase text-muted-foreground">
            If via Poland
          </span>
          <CodeSelect
            includeNone
            label={`VAT code when transiting Poland, ${name}`}
            value={cell.transitCode ?? NO_TRANSIT}
            onChange={(value) => {
              onChange({
                ...cell,
                transitCode: value === NO_TRANSIT ? undefined : (value as VatCode),
              });
            }}
          />
        </div>
      )}
      <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
        <Checkbox
          checked={Boolean(cell.accountantPending)}
          onChange={(e) => {
            onChange({ ...cell, accountantPending: e.target.checked || undefined });
          }}
        />
        Accountant pending
      </label>
    </div>
  );
}

function TransitLanes({
  lanes,
  onChange,
}: {
  lanes: TransitLane[];
  onChange: (lanes: TransitLane[]) => void;
}) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const valid = /^[A-Z]{2}$/.test(from) && /^[A-Z]{2}$/.test(to);

  return (
    <Card className="flex-1 min-w-[300px]">
      <CardHeader>
        <CardTitle>
          <GitBranch className="size-4 text-primary" />
          Transit lanes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs leading-5 text-muted-foreground">
          Hub routes through the Polish sorting centre count automatically. List any other country
          pair (either direction) to use the &ldquo;If via Poland&rdquo; code.
        </p>

        {lanes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No extra lanes.</p>
        ) : (
          <ul className="divide-y divide-admin-line-soft rounded-xl border border-border">
            {lanes.map((lane, i) => (
              <li
                key={`${lane.from}-${lane.to}-${i}`}
                className="flex items-center justify-between px-3 py-2 text-sm"
              >
                <span className="font-mono font-semibold text-admin-ink">
                  {lane.from} ↔ {lane.to}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Remove lane ${lane.from} to ${lane.to}`}
                  onClick={() => onChange(lanes.filter((_, j) => j !== i))}
                >
                  <X className="size-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            onChange([...lanes, { from, to }]);
            setFrom("");
            setTo("");
          }}
        >
          <div className="space-y-1">
            <Label htmlFor="lane-from" className="text-xs font-semibold text-admin-strong">
              From
            </Label>
            <Input
              id="lane-from"
              className="w-20 font-mono uppercase"
              maxLength={2}
              placeholder="DE"
              value={from}
              onChange={(e) => setFrom(e.target.value.toUpperCase())}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="lane-to" className="text-xs font-semibold text-admin-strong">
              To
            </Label>
            <Input
              id="lane-to"
              className="w-20 font-mono uppercase"
              maxLength={2}
              placeholder="NG"
              value={to}
              onChange={(e) => setTo(e.target.value.toUpperCase())}
            />
          </div>
          <Button type="submit" variant="outline" size="sm" disabled={!valid}>
            <Plus className="size-3.5" />
            Add lane
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/**
 * The VAT matrix as an editable draft: 7 routes by 4 client types, the invoice
 * wording per code and the transit lanes. Nothing is saved until "Publish";
 * that creates a new version, with a required reason, and never edits an old one.
 */
export function MatrixEditor({ active }: { active: VatMatrixContent }) {
  const [draft, setDraft] = useState<VatMatrixContent>(active);
  const [confirming, setConfirming] = useState(false);
  const { mutate: publish, isPending } = usePublishVatMatrix();

  const changes = diffMatrix(active, draft);
  const dirty = changes.length > 0;

  const setCell = (route: RouteType, client: ClientType, cell: VatCell) =>
    setDraft((d) => ({
      ...d,
      cells: { ...d.cells, [route]: { ...d.cells[route], [client]: cell } },
    }));

  const setNote = (code: VatCode, language: "pl" | "en", value: string) =>
    setDraft((d) => ({
      ...d,
      notes: {
        ...d.notes,
        [code]: { ...(d.notes[code] ?? { pl: "", en: "" }), [language]: value },
      },
    }));

  return (
    <div className="space-y-5">
      {dirty && (
        <div
          role="region"
          aria-label="Unpublished changes"
          className="mls-note mls-note-cust flex-wrap items-center justify-between gap-3 rounded-[14px] px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Pencil className="size-4 shrink-0" />
            <span className="text-sm font-bold">
              {changes.length} unpublished change{changes.length === 1 ? "" : "s"}
            </span>
            <span className="text-xs opacity-90">
              {changes.slice(0, 2).join(" · ")}
              {changes.length > 2 ? ` (+${changes.length - 2} more)` : ""}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setDraft(active)}>
              Discard
            </Button>
            <Can do="staff:write" fallback="disable">
              <Button size="sm" onClick={() => setConfirming(true)}>
                <Upload className="size-3.5" />
                Publish new version
              </Button>
            </Can>
          </div>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-background text-left">
                <th
                  scope="col"
                  className="w-[210px] px-3 py-2.5 text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle"
                >
                  Route
                </th>
                {CLIENT_TYPES.map((client) => (
                  <th
                    key={client}
                    scope="col"
                    className="px-3 py-2.5 text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle"
                  >
                    {CLIENT_TYPE_LABEL[client]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROUTE_TYPES.map((route) => (
                <tr key={route} className="border-b border-admin-line-soft align-top last:border-0">
                  <th scope="row" className="bg-card px-3 py-3 text-left font-normal">
                    <span className="font-mono text-[13px] font-bold text-admin-ink">
                      {route}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {ROUTE_LABEL[route]}
                    </span>
                  </th>
                  {CLIENT_TYPES.map((client) => {
                    const orig = active.cells[route][client];
                    const cur = draft.cells[route][client];
                    const cellChanged =
                      orig.code !== cur.code ||
                      orig.transitCode !== cur.transitCode ||
                      Boolean(orig.accountantPending) !== Boolean(cur.accountantPending);
                    return (
                      <td key={client} className="p-2">
                        <MatrixCell
                          route={route}
                          client={client}
                          cell={cur}
                          changed={cellChanged}
                          onChange={(cell) => setCell(route, client, cell)}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-admin-line-soft bg-background px-4 py-2.5 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info">23 · standard</Badge>
            <Badge variant="success">0 · zero-rated</Badge>
            <Badge variant="violet">RC · reverse charge</Badge>
            <Badge variant="neutral">NP · not taxable in PL</Badge>
            <Badge variant="warning">NP_REVIEW · accountant decides</Badge>
          </div>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" />
            Accountant pending flag
          </span>
        </div>
      </Card>

      <div className="flex flex-wrap items-start gap-5">
        <Card className="flex-[2] min-w-[320px]">
          <CardHeader>
            <CardTitle>
              <FileText className="size-4 text-primary" />
              Invoice wording per code
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Printed on the invoice under each code, in Polish and English. Leave 23% empty.
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              {VAT_CODES.map((code) => (
                <div
                  key={code}
                  className="space-y-2 rounded-xl border border-border bg-background p-3"
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-admin-ink">
                    <Badge variant={vatCodeBadgeVariant(code)}>{code}</Badge>
                    <span>{VAT_CODE_LABEL[code]}</span>
                  </div>
                  <div className="space-y-1">
                    <Label
                      htmlFor={`note-pl-${code}`}
                      className="text-xs font-semibold text-admin-strong"
                    >
                      Polish
                    </Label>
                    <Textarea
                      id={`note-pl-${code}`}
                      rows={2}
                      value={draft.notes[code]?.pl ?? ""}
                      onChange={(e) => setNote(code, "pl", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label
                      htmlFor={`note-en-${code}`}
                      className="text-xs font-semibold text-admin-strong"
                    >
                      English
                    </Label>
                    <Textarea
                      id={`note-en-${code}`}
                      rows={2}
                      value={draft.notes[code]?.en ?? ""}
                      onChange={(e) => setNote(code, "en", e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <TransitLanes
          lanes={draft.transitLanes}
          onChange={(transitLanes) => setDraft((d) => ({ ...d, transitLanes }))}
        />
      </div>

      <ReasonDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Publish a new VAT matrix version"
        visibility="internal"
        visibilityNote="Internal audit trail. New orders use this version straight away; existing orders keep the version they were taxed under."
        description={
          <ul className="max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5 text-xs text-admin-strong">
            {changes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        }
        label="Reason for this version"
        placeholder="For example: accountant confirmed R3 private is not taxable in Poland"
        required
        confirmLabel={isPending ? "Publishing…" : "Publish"}
        isLoading={isPending}
        onConfirm={(reason) =>
          publish({ ...draft, reason }, { onSuccess: () => setConfirming(false) })
        }
      />
    </div>
  );
}
