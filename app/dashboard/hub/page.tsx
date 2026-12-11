"use client";

import { useState } from "react";
import {
  useHubConfig,
  useSetHubRouting,
  useSetCompeteBestPrice,
} from "@/hooks/admin/use-hub";
import type { SortingCenter } from "@/types/hub";
import SortingCenterSheet from "@/components/hub/sorting-center-sheet";
import TierWindowsCard from "@/components/hub/tier-windows-card";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertTriangle,
  Building2,
  Check,
  Copy,
  Info,
  Loader2,
  Plus,
  Route,
  ServerCog,
} from "lucide-react";
import { formatDateTime } from "@/utils/format-date";

/**
 * Hub routing configuration.
 *
 * Two switches that nest: hub routing is the master, compete-best-price only
 * means anything while the master is on. Rather than restate that logic here,
 * the page renders the server's own `routingMode` sentence — one source of
 * truth for what the current combination actually does.
 */
export default function HubPage() {
  const { data: config, isLoading } = useHubConfig();
  const { mutate: setRouting, isPending: routingPending } = useSetHubRouting();
  const { mutate: setCompete, isPending: competePending } =
    useSetCompeteBestPrice();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [selectedCenter, setSelectedCenter] = useState<SortingCenter | null>(
    null,
  );
  const [copied, setCopied] = useState(false);

  const openCreate = () => {
    setSelectedCenter(null);
    setSheetOpen(true);
  };

  const openEdit = (center: SortingCenter) => {
    setSelectedCenter(center);
    setSheetOpen(true);
  };

  const handleCopyAddress = async () => {
    if (!config?.activeHub) return;
    const { name, code, address } = config.activeHub;
    const lines = [
      `${name} (${code})`,
      ...(address.streetLines ?? []),
      `${address.postalCode} ${address.city}`,
      address.countryCode,
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-brand-blue" />
      </div>
    );
  }

  const centers = config?.sortingCenters ?? [];
  const usingEnvFallback = config?.activeHub?.source === "environment";
  const noCentreConfigured = !config?.configured;
  const hubEnabled = config?.hubRoutingEnabled ?? false;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="mls-eyebrow">Configuration</span>
          <h1 className="mt-1 flex items-center gap-2.5 text-[28px] leading-8 font-extrabold tracking-tight text-admin-ink">
            <Route className="size-6 text-brand-blue" />
            Hub and routing
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Route some shipments through a Momentum sorting centre before the
            final carrier.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          Add centre
        </Button>
      </div>

      {/* Master routing switches */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card>
          <CardContent className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <Label
                htmlFor="hub-routing-switch"
                className="text-[15px] leading-5 font-bold text-admin-ink"
              >
                Hub routing
              </Label>
              <p className="text-xs leading-4 text-muted-foreground">
                Master switch. Off: every shipment goes straight to the carrier.
              </p>
            </div>
            <Switch
              id="hub-routing-switch"
              checked={hubEnabled}
              disabled={routingPending}
              onCheckedChange={(checked) => setRouting(checked)}
            />
          </CardContent>
        </Card>

        <Card className={hubEnabled ? undefined : "opacity-65"}>
          <CardContent className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <Label
                htmlFor="compete-best-price-switch"
                className="text-[15px] leading-5 font-bold text-admin-ink"
              >
                Compete on best price
              </Label>
              <p className="text-xs leading-4 text-muted-foreground">
                {hubEnabled
                  ? "Offer the hub route only when it is cheaper than going direct. Off: every tier routes through the centre."
                  : "Has no effect while hub routing is off."}
              </p>
            </div>
            <Switch
              id="compete-best-price-switch"
              checked={config?.competeBestPrice ?? false}
              disabled={competePending || !hubEnabled}
              onCheckedChange={(checked) => setCompete(checked)}
            />
          </CardContent>
        </Card>
      </div>

      {/* Contextual callout notes */}
      {!hubEnabled && (
        <div className="mls-note mls-note-warn">
          <AlertTriangle />
          <span>
            Hub routing is off, so “Compete on best price” and the centres below
            have no effect right now.
          </span>
        </div>
      )}

      {hubEnabled && noCentreConfigured && (
        <div className="mls-note mls-note-danger">
          <AlertTriangle />
          <div>
            <p className="font-bold">
              Hub routing is on, but no sorting centre is configured.
            </p>
            <p className="mt-0.5 font-normal">
              Quotes stay direct-only until a centre is created and activated.
            </p>
          </div>
        </div>
      )}

      {usingEnvFallback && (
        <div className="mls-note mls-note-warn">
          <ServerCog />
          <div>
            <p className="font-bold">Using the environment fallback centre.</p>
            <p className="mt-0.5 font-normal">
              This address comes from deploy-time configuration, not the
              database. Activating any centre below replaces it.
            </p>
          </div>
        </div>
      )}

      {config?.routingMode && (
        <div className="mls-note mls-note-info">
          <Info />
          <span>
            <strong>Currently:</strong> {config.routingMode}
          </span>
        </div>
      )}

      {/* Express / Economy / Ground windows (MLS checklist #5) */}
      <TierWindowsCard
        key={JSON.stringify(config?.tierWindows ?? null)}
        saved={config?.tierWindows}
      />

      {/* Main row: Sorting centres table + Active centre details */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card className="overflow-hidden lg:col-span-3">
          <CardHeader>
            <CardTitle>
              <Building2 className="size-4 text-brand-blue" />
              Sorting centres
            </CardTitle>
            <CardAction>
              <Button size="sm" onClick={openCreate}>
                <Plus className="size-3.5" />
                Add centre
              </Button>
            </CardAction>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead numeric>Handling</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {centers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Building2 className="size-8 opacity-25" />
                      <p>No sorting centres yet.</p>
                      <Button variant="link" onClick={openCreate}>
                        Add your first centre
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                centers.map((center) => {
                  const isSelected =
                    sheetOpen && selectedCenter?.id === center.id;
                  return (
                    <TableRow
                      key={center.id}
                      data-state={isSelected ? "selected" : undefined}
                      className="cursor-pointer"
                      onClick={() => openEdit(center)}
                    >
                      <TableCell>
                        <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs font-bold text-admin-ink">
                          {center.code}
                        </code>
                      </TableCell>
                      <TableCell className="font-semibold text-brand-blue">
                        {center.name}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {center.city}, {center.countryCode}
                      </TableCell>
                      <TableCell className="text-sm text-admin-ink">
                        <span>{center.contactName}</span>
                        <span className="block text-xs text-muted-foreground">
                          {center.contactPhone}
                        </span>
                      </TableCell>
                      <TableCell numeric className="text-sm text-admin-strong">
                        {center.dwellDays} day{center.dwellDays !== 1 ? "s" : ""}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          kind="flow"
                          status={center.isActive ? "ACTIVE" : "INACTIVE"}
                          label={center.isActive ? "Active" : "Standby"}
                          tone={center.isActive ? "success" : "neutral"}
                        />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDateTime(center.updatedAt)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </Card>

        {/* Active centre card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>
              <Building2 className="size-4 text-brand-blue" />
              Active centre
            </CardTitle>
            {config?.activeHub && (
              <CardAction>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyAddress}
                >
                  {copied ? (
                    <>
                      <Check className="size-3.5 text-success-fg" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" />
                      Copy address
                    </>
                  )}
                </Button>
              </CardAction>
            )}
          </CardHeader>
          <CardContent>
            {config?.activeHub ? (
              <div className="space-y-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-base font-bold text-admin-ink">
                    {config.activeHub.name}
                  </p>
                  <code className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-bold text-admin-strong">
                    {config.activeHub.code}
                  </code>
                </div>

                <div className="rounded-xl border border-border bg-background/60 p-3.5 font-mono text-xs leading-5 text-admin-strong">
                  {config.activeHub.address.streetLines?.map((line, idx) => (
                    <div key={idx}>{line}</div>
                  ))}
                  <div>
                    {config.activeHub.address.postalCode}{" "}
                    {config.activeHub.address.city}
                  </div>
                  <div>{config.activeHub.address.countryCode}</div>
                </div>

                <div className="space-y-2.5 border-t border-admin-line-soft pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Hub handling
                    </span>
                    <span className="font-semibold tabular-nums text-admin-ink">
                      {config.activeHub.dwellDays} day
                      {config.activeHub.dwellDays !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Source
                    </span>
                    <Badge
                      variant={
                        config.activeHub.source === "database"
                          ? "info"
                          : "warning"
                      }
                    >
                      {config.activeHub.source}
                    </Badge>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                <Building2 className="mx-auto mb-2 size-8 opacity-25" />
                <p className="text-sm">No active centre configured.</p>
                <Button
                  variant="link"
                  size="sm"
                  className="mt-1"
                  onClick={openCreate}
                >
                  Create a centre
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <SortingCenterSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        center={selectedCenter}
      />
    </div>
  );
}
