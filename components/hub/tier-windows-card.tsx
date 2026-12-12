"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Clock, Loader2 } from "lucide-react";
import { useSetTierWindows } from "@/hooks/admin/use-hub";
import type { TierKey, TierWindows } from "@/types/hub";

/** Olakunle's defaults, used until the server returns saved windows. */
export const DEFAULT_TIER_WINDOWS: TierWindows = {
  express: { minDays: 3, maxDays: 5 },
  economy: { minDays: 5, maxDays: 7 },
  ground: { minDays: 7, maxDays: 10 },
};

const TIERS: { key: TierKey; label: string; hint: string }[] = [
  { key: "express", label: "Express", hint: "Fastest route that fits." },
  {
    key: "economy",
    label: "Economy",
    hint: "Cheapest remaining route that fits, often a mix of carriers.",
  },
  { key: "ground", label: "Ground", hint: "Cheapest route that fits." },
];

/**
 * Mirrors the server's rules so staff see the problem before saving. The
 * server checks again; this only saves a round trip.
 *
 * @param windows - The windows being edited.
 * @returns One message per problem, empty when the windows can be saved.
 */
export function tierWindowProblems(windows: TierWindows): string[] {
  const problems: string[] = [];
  for (const { key, label } of TIERS) {
    const { minDays, maxDays } = windows[key];
    if (!Number.isInteger(minDays) || !Number.isInteger(maxDays)) {
      problems.push(`${label}: use whole days.`);
    } else if (minDays < 0 || maxDays < 1 || maxDays > 60) {
      problems.push(`${label}: days must be between 0 and 60.`);
    } else if (minDays > maxDays) {
      problems.push(`${label}: the first day must not be after the last.`);
    }
  }
  if (windows.economy.maxDays < windows.express.maxDays) {
    problems.push("Economy must not end before Express.");
  }
  if (windows.ground.maxDays < windows.economy.maxDays) {
    problems.push("Ground must not end before Economy.");
  }
  return problems;
}

interface TierWindowsCardProps {
  /** Saved windows from the server, or undefined before the first save. */
  saved: TierWindows | undefined;
}

/**
 * Express / Economy / Ground delivery windows (MLS checklist #5).
 *
 * Customers see each window as the option's delivery time, counted door to
 * door in business days with hub handling included. A tier is hidden when no
 * route fits its window.
 *
 * @helper: The parent passes a `key` built from the saved windows, so a save
 * or refetch resets this form without syncing state in an effect.
 */
export default function TierWindowsCard({ saved }: TierWindowsCardProps) {
  const initial = saved ?? DEFAULT_TIER_WINDOWS;
  const [windows, setWindows] = useState<TierWindows>(initial);
  const { mutate: save, isPending } = useSetTierWindows();

  const problems = tierWindowProblems(windows);
  const dirty = JSON.stringify(windows) !== JSON.stringify(initial);

  const setDay = (key: TierKey, field: "minDays" | "maxDays", raw: string) => {
    const value = raw === "" ? Number.NaN : Number(raw);
    setWindows((prev) => ({ ...prev, [key]: { ...prev[key], [field]: value } }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Clock className="size-4 text-brand-blue" />
          Delivery options
        </CardTitle>
        <CardDescription>
          The window customers see for each option, door to door in business
          days, hub handling included. An option is hidden when no route fits
          its window or when it would cost more than a faster option.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {TIERS.map(({ key, label, hint }) => (
            <fieldset
              key={key}
              className="space-y-2 rounded-xl border border-border bg-background/60 p-4"
            >
              <legend className="px-1 text-sm font-bold text-admin-ink">
                {label}
              </legend>
              <p className="text-xs text-muted-foreground">{hint}</p>
              <div className="flex items-end gap-2">
                <div className="space-y-1">
                  <Label htmlFor={`tier-${key}-min`}>From</Label>
                  <Input
                    id={`tier-${key}-min`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={60}
                    value={Number.isNaN(windows[key].minDays) ? "" : windows[key].minDays}
                    onChange={(e) => setDay(key, "minDays", e.target.value)}
                    className="w-20 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`tier-${key}-max`}>To</Label>
                  <Input
                    id={`tier-${key}-max`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={60}
                    value={Number.isNaN(windows[key].maxDays) ? "" : windows[key].maxDays}
                    onChange={(e) => setDay(key, "maxDays", e.target.value)}
                    className="w-20 font-mono"
                  />
                </div>
                <span className="pb-2 text-xs text-muted-foreground">
                  business days
                </span>
              </div>
            </fieldset>
          ))}
        </div>

        {problems.length > 0 && (
          <ul className="space-y-0.5 text-xs text-danger-fg" role="alert">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        )}
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={!dirty || isPending}
          onClick={() => setWindows(initial)}
        >
          Reset
        </Button>
        <Button
          type="button"
          disabled={!dirty || problems.length > 0 || isPending}
          onClick={() => save(windows)}
        >
          {isPending && <Loader2 className="size-4 animate-spin" />}
          Save windows
        </Button>
      </CardFooter>
    </Card>
  );
}
