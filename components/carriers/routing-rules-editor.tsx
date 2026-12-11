"use client";

import React, { useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  Globe2,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  CarrierRouteRule,
  CarrierRoutingRules,
} from "@/types/carriers";

interface RoutingRulesEditorProps {
  carrierName: string;
  value: CarrierRoutingRules;
  defaults?: CarrierRoutingRules;
  onChange: (next: CarrierRoutingRules) => void;
}

const ENDPOINT_PRESETS = [
  { value: "ANY", label: "ANY (Any country)" },
  { value: "EU", label: "EU (All EU-27 countries)" },
  { value: "NON_EU", label: "NON_EU (Outside EU-27)" },
  { value: "PL", label: "PL (Poland)" },
  { value: "NG", label: "NG (Nigeria)" },
  { value: "US", label: "US (United States)" },
  { value: "GB", label: "GB (United Kingdom)" },
  { value: "DE", label: "DE (Germany)" },
  { value: "CUSTOM", label: "Custom ISO-2 code…" },
];

const isValidEndpoint = (v: string) => {
  const s = v.trim().toUpperCase();
  return s === "ANY" || s === "EU" || s === "NON_EU" || /^[A-Z]{2}$/.test(s);
};

function EndpointPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const isPreset = ENDPOINT_PRESETS.some(
    (p) => p.value !== "CUSTOM" && p.value === value,
  );
  const [customMode, setCustomMode] = useState(!isPreset && Boolean(value));

  return (
    <div className="space-y-1">
      <Label className="text-[11px] font-semibold text-admin-ink-2">
        {label}
      </Label>
      <Select
        value={customMode ? "CUSTOM" : value || "ANY"}
        onValueChange={(next) => {
          if (next === "CUSTOM") {
            setCustomMode(true);
            onChange("");
          } else {
            setCustomMode(false);
            onChange(next);
          }
        }}
      >
        <SelectTrigger className="h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ENDPOINT_PRESETS.map((p) => (
            <SelectItem key={p.value} value={p.value}>
              {p.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {customMode && (
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder="ISO-2 code (e.g. FR, IT, CA)"
          maxLength={2}
          className="h-8 uppercase font-mono mt-1"
        />
      )}
    </div>
  );
}

function CountryTagInput({
  label,
  hint,
  codes,
  onChange,
  placeholder = "e.g. PL, DE, NG, EU",
}: {
  label: string;
  hint: string;
  codes: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");

  const addCodes = () => {
    const tokens = draft
      .split(/[\s,;]+/)
      .map((t) => t.trim().toUpperCase())
      .filter((t) => isValidEndpoint(t));
    if (tokens.length === 0) return;
    onChange(Array.from(new Set([...codes, ...tokens])).sort());
    setDraft("");
  };

  return (
    <div className="space-y-2">
      <div>
        <Label className="text-xs font-semibold text-admin-ink">{label}</Label>
        <p className="text-xs text-admin-ink-3 mt-0.5">{hint}</p>
      </div>
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCodes();
            }
          }}
          placeholder={placeholder}
          className="h-9 uppercase"
        />
        <Button type="button" variant="outline" size="sm" onClick={addCodes}>
          <Plus className="size-3.5 mr-1" />
          Add
        </Button>
      </div>
      {codes.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {codes.map((code) => (
            <Badge
              key={code}
              variant="secondary"
              className="gap-1 font-mono text-xs"
            >
              {code}
              <button
                type="button"
                aria-label={`Remove ${code}`}
                onClick={() => onChange(codes.filter((c) => c !== code))}
                className="ml-0.5 hover:text-admin-danger"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-xs text-admin-ink-3 italic">None configured</p>
      )}
    </div>
  );
}

export function RoutingRulesEditor({
  carrierName,
  value,
  defaults,
  onChange,
}: RoutingRulesEditorProps) {
  const allowAllOrigins =
    value.allowedOrigins === undefined || value.allowedOrigins === "ALL";
  const allowAllDestinations =
    value.allowedDestinations === undefined ||
    value.allowedDestinations === "ALL";
  const routeRules = value.routeRules ?? [];

  // Draft state for adding a new custom route rule
  const [draftOrigin, setDraftOrigin] = useState("NG");
  const [draftDest, setDraftDest] = useState("PL");
  const [draftBidirectional, setDraftBidirectional] = useState(true);
  const [draftAction, setDraftAction] = useState<"EXCLUDE" | "ALLOW">("EXCLUDE");
  const [draftNote, setDraftNote] = useState("");

  const canAddRule = isValidEndpoint(draftOrigin) && isValidEndpoint(draftDest);

  const handleAddRule = () => {
    if (!canAddRule) return;
    const nextRule: CarrierRouteRule = {
      id: `rule-${Date.now()}`,
      origin: draftOrigin.trim().toUpperCase(),
      destination: draftDest.trim().toUpperCase(),
      bidirectional: draftBidirectional,
      action: draftAction,
      ...(draftNote.trim() ? { note: draftNote.trim() } : {}),
    };
    onChange({
      ...value,
      routeRules: [...routeRules, nextRule],
    });
    setDraftNote("");
  };

  const handleRemoveRule = (index: number) => {
    onChange({
      ...value,
      routeRules: routeRules.filter((_, i) => i !== index),
    });
  };

  const handleReset = () => {
    onChange(
      defaults
        ? { ...defaults }
        : {
            allowedOrigins: "ALL",
            excludedOrigins: [],
            allowedDestinations: "ALL",
            excludedDestinations: [],
            excludedCountries: [],
            routeRules: [],
          },
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 rounded-lg border border-admin-line-soft bg-admin-bg-subtle p-3">
        <div className="flex items-start gap-2.5">
          <Globe2 className="size-4 text-admin-brand mt-0.5 shrink-0" />
          <div className="text-xs text-admin-ink-2">
            <p className="font-semibold text-admin-ink">
              Granular Route Rules & Exceptions for {carrierName}
            </p>
            <p className="mt-0.5">
              Combine region variables (<span className="font-mono">EU</span>,{" "}
              <span className="font-mono">NON_EU</span>,{" "}
              <span className="font-mono">ANY</span>) with any 2-letter ISO
              country code (e.g. <span className="font-mono">NG</span>,{" "}
              <span className="font-mono">PL</span>,{" "}
              <span className="font-mono">US</span>). Excluded routes
              automatically fall back to other active carriers.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleReset}
          className="shrink-0"
        >
          <RotateCcw className="size-3.5 mr-1" />
          Reset defaults
        </Button>
      </div>

      {/* Granular Custom Route Rules Builder */}
      <div className="rounded-lg border border-admin-line-soft p-4 space-y-4">
        <div>
          <Label className="text-xs font-semibold text-admin-ink">
            Custom route rules
          </Label>
          <p className="text-xs text-admin-ink-3 mt-0.5">
            Define exact exceptions or allow-rules (e.g.{" "}
            <span className="font-mono">NG ↔ PL (Exclude)</span>,{" "}
            <span className="font-mono">EU → US (Exclude)</span>,{" "}
            <span className="font-mono">EU → EU (Allow)</span>). Exclude rules
            always take priority over Allow rules.
          </p>
        </div>

        {/* Existing Rules List */}
        {routeRules.length > 0 ? (
          <div className="space-y-2">
            {routeRules.map((rule, idx) => (
              <div
                key={rule.id || `${rule.origin}-${rule.destination}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-admin-line-soft bg-admin-bg-subtle px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={rule.action === "EXCLUDE" ? "destructive" : "success"}
                    className="text-[10px]"
                  >
                    {rule.action === "EXCLUDE" ? "EXCLUDE" : "ALLOW ONLY"}
                  </Badge>
                  <span className="font-mono font-bold text-admin-ink">
                    {rule.origin}
                  </span>
                  {rule.bidirectional ? (
                    <ArrowLeftRight className="size-3.5 text-admin-ink-3" />
                  ) : (
                    <ArrowRight className="size-3.5 text-admin-ink-3" />
                  )}
                  <span className="font-mono font-bold text-admin-ink">
                    {rule.destination}
                  </span>
                  {rule.note && (
                    <span className="text-admin-ink-3">· {rule.note}</span>
                  )}
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7 shrink-0"
                  onClick={() => handleRemoveRule(idx)}
                  aria-label="Remove route rule"
                >
                  <Trash2 className="size-3.5 text-admin-danger" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-admin-ink-3 italic">
            No custom route rules configured yet.
          </p>
        )}

        {/* Add New Rule Form */}
        <div className="rounded-lg border border-dashed border-admin-line-soft p-3 space-y-3 bg-white">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <EndpointPicker
              label="Origin"
              value={draftOrigin}
              onChange={setDraftOrigin}
            />
            <EndpointPicker
              label="Destination"
              value={draftDest}
              onChange={setDraftDest}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold text-admin-ink-2">
                Action
              </Label>
              <Select
                value={draftAction}
                onValueChange={(v) => setDraftAction(v as "EXCLUDE" | "ALLOW")}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EXCLUDE">
                    Exclude (fall back to other carriers)
                  </SelectItem>
                  <SelectItem value="ALLOW">
                    Allow only matching routes
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-md border border-admin-line-soft px-3 py-2 self-end h-9">
              <Label
                htmlFor="rule-bidirectional"
                className="text-xs font-medium text-admin-ink"
              >
                Both directions (↔)
              </Label>
              <Switch
                id="rule-bidirectional"
                checked={draftBidirectional}
                onCheckedChange={setDraftBidirectional}
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Input
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              placeholder="Optional note (e.g. Use FedEx/DHL for Poland routes)"
              className="h-9 text-xs"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canAddRule}
              onClick={handleAddRule}
              className="shrink-0"
            >
              <Plus className="size-3.5 mr-1" />
              Add rule
            </Button>
          </div>
        </div>
      </div>

      {/* Bi-directional Country Exceptions */}
      <div className="rounded-lg border border-admin-line-soft p-4 space-y-3">
        <CountryTagInput
          label="Excluded countries / regions (either direction)"
          hint="Quick list: any route originating from OR destined to these countries/regions skips this carrier."
          codes={value.excludedCountries ?? []}
          onChange={(excludedCountries) =>
            onChange({ ...value, excludedCountries })
          }
          placeholder="e.g. PL, MT, MC"
        />
      </div>

      {/* Origin Rules */}
      <div className="rounded-lg border border-admin-line-soft p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <Label className="text-xs font-semibold text-admin-ink">
              Allow all origin countries
            </Label>
            <p className="text-xs text-admin-ink-3">
              Turn off to restrict this carrier to specific origin countries or regions (e.g. PL, EU).
            </p>
          </div>
          <Switch
            checked={allowAllOrigins}
            onCheckedChange={(checked) =>
              onChange({
                ...value,
                allowedOrigins: checked
                  ? "ALL"
                  : Array.isArray(defaults?.allowedOrigins)
                    ? [...defaults.allowedOrigins]
                    : [],
              })
            }
          />
        </div>

        {!allowAllOrigins && (
          <CountryTagInput
            label="Allowed origin countries / regions"
            hint="Only shipments picking up in these countries or regions can use this carrier."
            codes={Array.isArray(value.allowedOrigins) ? value.allowedOrigins : []}
            onChange={(allowedOrigins) => onChange({ ...value, allowedOrigins })}
          />
        )}

        <CountryTagInput
          label="Excluded origin countries / regions"
          hint="Skip this carrier when pickup is in any of these."
          codes={value.excludedOrigins ?? []}
          onChange={(excludedOrigins) =>
            onChange({ ...value, excludedOrigins })
          }
        />
      </div>

      {/* Destination Rules */}
      <div className="rounded-lg border border-admin-line-soft p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <Label className="text-xs font-semibold text-admin-ink">
              Allow all destination countries
            </Label>
            <p className="text-xs text-admin-ink-3">
              Turn off to restrict this carrier to specific destination countries or regions (e.g. EU).
            </p>
          </div>
          <Switch
            checked={allowAllDestinations}
            onCheckedChange={(checked) =>
              onChange({
                ...value,
                allowedDestinations: checked
                  ? "ALL"
                  : Array.isArray(defaults?.allowedDestinations)
                    ? [...defaults.allowedDestinations]
                    : [],
              })
            }
          />
        </div>

        {!allowAllDestinations && (
          <CountryTagInput
            label="Allowed destination countries / regions"
            hint="Only shipments delivering to these countries or regions can use this carrier."
            codes={
              Array.isArray(value.allowedDestinations)
                ? value.allowedDestinations
                : []
            }
            onChange={(allowedDestinations) =>
              onChange({ ...value, allowedDestinations })
            }
          />
        )}

        <CountryTagInput
          label="Excluded destination countries / regions"
          hint="Skip this carrier when delivery is to any of these (e.g. MT, MC)."
          codes={value.excludedDestinations ?? []}
          onChange={(excludedDestinations) =>
            onChange({ ...value, excludedDestinations })
          }
        />
      </div>
    </div>
  );
}
