"use client";

import { useState } from "react";
import { getApiErrorMessage } from "@/lib/api-error";
import { useCarriers } from "@/hooks/carriers/use-carriers";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  AlertTriangle,
  ArrowLeftRight,
  Loader2,
  MoreHorizontal,
  Percent,
  Plus,
  Settings2,
  Truck,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import CarrierDetailSheet from "@/components/carriers/carrier-detail-sheet";
import { Carrier } from "@/types/carriers";
import { formatDateTime } from "@/utils/format-date";
import GlobalCommissionSheet from "@/components/carriers/global-commission-sheet";
import {
  FulfilmentModeDialog,
  effectiveMode,
} from "@/components/carriers/fulfilment-mode-dialog";
import { ALWAYS_MANUAL_SLUGS } from "@/lib/api/carriers/constants";
import { Can } from "@/components/auth/can";

export default function CarriersPage() {
  const { data: carriers, isLoading, isError, error } = useCarriers();
  const [selectedCarrier, setSelectedCarrier] = useState<Carrier | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isGlobalSheetOpen, setIsGlobalSheetOpen] = useState(false);
  const [isFulfilmentOpen, setIsFulfilmentOpen] = useState(false);

  const handleCreate = () => {
    setSelectedCarrier(null);
    setIsSheetOpen(true);
  };

  const handleEdit = (carrier: Carrier) => {
    setSelectedCarrier(carrier);
    setIsSheetOpen(true);
  };

  const hasActiveCarriers = carriers?.some((c) => c.isActive && c.slug);
  const carriersWithoutSlug = carriers?.filter((c) => !c.slug);
  const hasConfigErrors = (carriersWithoutSlug?.length ?? 0) > 0;

  if (isError) {
    return (
      <div className="space-y-5">
        <div>
          <span className="mls-eyebrow">Configuration</span>
          <h1 className="mt-1 flex items-center gap-2.5 text-[28px] leading-8 font-extrabold tracking-tight text-admin-ink">
            <Truck className="size-6 text-brand-blue" />
            Carriers
          </h1>
        </div>
        <div className="mls-note mls-note-danger flex-col items-start gap-3 p-5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-bold">Failed to load carriers.</p>
              <p className="mt-0.5 font-normal">
                {getApiErrorMessage(error, "Unknown error occurred.")}
              </p>
            </div>
          </div>
          <Button
            variant="destructive-outline"
            size="sm"
            onClick={() => window.location.reload()}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="mls-eyebrow">Configuration</span>
          <h1 className="mt-1 flex items-center gap-2.5 text-[28px] leading-8 font-extrabold tracking-tight text-admin-ink">
            <Truck className="size-6 text-brand-blue" />
            Carriers
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Integrations, fulfilment mode and commission per carrier. Customers
            only ever see “Momentum” service names.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <Can do="carrier:write">
            <Button
              variant="outline"
              onClick={() => setIsFulfilmentOpen(true)}
              disabled={!carriers?.length}
            >
              <ArrowLeftRight className="size-4" />
              Fulfilment mode…
            </Button>
          </Can>
          <Button
            variant="outline"
            onClick={() => setIsGlobalSheetOpen(true)}
          >
            <Percent className="size-4" />
            Global commission
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="size-4" />
            Add carrier
          </Button>
        </div>
      </div>

      {!isLoading && !hasActiveCarriers && (carriers?.length ?? 0) > 0 && (
        <div className="mls-note mls-note-warn">
          <AlertTriangle />
          <span>
            <strong>System warning:</strong> No active shipping carriers are
            configured with a valid slug. Users will not be able to get shipping
            estimates.
          </span>
        </div>
      )}

      {!isLoading && hasConfigErrors && (
        <div className="mls-note mls-note-danger">
          <AlertTriangle />
          <span>
            <strong>Configuration error:</strong> {carriersWithoutSlug?.length}{" "}
            carrier(s) are missing a programmatic slug. Please configure them to
            enable integrations.
          </span>
        </div>
      )}

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Carrier</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Fulfilment</TableHead>
              <TableHead>Base URL</TableHead>
              <TableHead>API key</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="w-[60px]">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">
                  <div className="flex items-center justify-center gap-2 text-muted-foreground">
                    <Loader2 className="size-4 animate-spin text-brand-blue" />
                    Loading carriers...
                  </div>
                </TableCell>
              </TableRow>
            ) : carriers?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Truck className="size-8 opacity-25" />
                    <p>No carriers configured yet.</p>
                    <Button variant="link" onClick={handleCreate}>
                      Add your first carrier
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              carriers?.map((carrier) => {
                const alwaysManual = ALWAYS_MANUAL_SLUGS.includes(carrier.slug);
                const mode = effectiveMode(carrier);
                const isSelected =
                  isSheetOpen && selectedCarrier?.id === carrier.id;

                return (
                  <TableRow
                    key={carrier.id}
                    data-state={isSelected ? "selected" : undefined}
                    className="cursor-pointer"
                    onClick={() => handleEdit(carrier)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEdit(carrier);
                          }}
                          className="text-left text-sm font-bold text-brand-blue hover:text-brand-blue-hover hover:underline"
                        >
                          {carrier.name}
                        </button>
                        {carrier.isConfigured === false && (
                          <Badge
                            variant="warning"
                            title="The server cannot quote this carrier (missing credentials, or an older server build), so it is never offered."
                          >
                            <AlertTriangle className="size-3" />
                            Not configured
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {carrier.slug ? (
                        <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-admin-strong">
                          {carrier.slug}
                        </code>
                      ) : (
                        <Badge variant="danger">Missing slug</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        kind="flow"
                        status={carrier.isActive ? "ACTIVE" : "INACTIVE"}
                        label={carrier.isActive ? "Active" : "Inactive"}
                        tone={carrier.isActive ? "success" : "neutral"}
                      />
                    </TableCell>
                    <TableCell>
                      {alwaysManual ? (
                        <Badge variant="violet">Manual (always)</Badge>
                      ) : mode === "MANUAL" ? (
                        <Badge variant="neutral">Manual</Badge>
                      ) : (
                        <Badge variant="info">Automatic</Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {carrier.baseUrl || "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-admin-strong">
                      {carrier.apiKey
                        ? "••••••••" + carrier.apiKey.slice(-4)
                        : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(carrier.createdAt)}
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${carrier.name}`}
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(carrier)}>
                            <Settings2 className="mr-2 size-4" />
                            Configure
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <CarrierDetailSheet
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        carrier={selectedCarrier}
      />
      <GlobalCommissionSheet
        open={isGlobalSheetOpen}
        onOpenChange={setIsGlobalSheetOpen}
      />
      <FulfilmentModeDialog
        open={isFulfilmentOpen}
        onOpenChange={setIsFulfilmentOpen}
        carriers={carriers ?? []}
      />
    </div>
  );
}
