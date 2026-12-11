"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

import { useLeads, useDeleteLead } from "@/hooks/leads/use-leads";
import {
  useShipments,
  useUserShipments,
} from "@/hooks/shipments/use-shipments";
import { useDebounce } from "@/hooks/use-debounce";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Pager } from "@/components/admin/pager";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Loader2,
  Search,
  FileText,
  MoreHorizontal,
  Trash2,
  Copy,
  Target,
  Mail,
  User as UserIcon,
  Eye,
} from "lucide-react";
import EstimateDetailSheet from "@/components/shipments/estimate-detail-sheet";
import type { AdminLead } from "@/types/admin-user-resources";
import { formatDateTime } from "@/utils/format-date";
import { findShipmentForEstimate } from "@/utils/estimate-shipment-correlation";
import CopyButton from "@/components/ui/copy-button";
import { formatCurrency } from "@/utils/format-currency";

/**
 * Main Shipping Estimates (Marketing Leads) page.
 * Lists all generated estimates across the system with conversion indicators.
 */
export default function LeadsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [limit, setLimit] = useState(20);

  // Detail Sheet State
  const [selectedEstimate, setSelectedEstimate] = useState<AdminLead | null>(
    null,
  );

  const { data: responseData, isLoading } = useLeads({
    page,
    limit,
    search: debouncedSearch,
  });

  const { mutate: deleteLead } = useDeleteLead();
  const [leadToDelete, setLeadToDelete] = useState<string | null>(null);

  /**
   * Fetch shipments for the selected estimate's user to show correlation.
   */
  const { data: shipmentsData } = useUserShipments({
    userId: selectedEstimate?.user?.id ?? "",
    page: 1,
    limit: 100,
  });

  const linkedShipment = useMemo(
    () =>
      selectedEstimate && shipmentsData?.data
        ? findShipmentForEstimate(selectedEstimate, shipmentsData.data)
        : null,
    [selectedEstimate, shipmentsData],
  );

  const leads = responseData?.data ?? [];
  const pagination = responseData?.pagination;

  /**
   * Fetch a pool of recent shipments to correlate with the leads list.
   */
  const { data: allShipmentsPool } = useShipments({
    limit: 200,
  });

  const shipments = allShipmentsPool?.data ?? [];

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="mls-eyebrow block">Growth</span>
          <h1 className="flex items-center gap-2.5 text-[26px] leading-[32px] font-bold tracking-[-0.02em] text-admin-ink">
            <Target className="size-6 text-primary" />
            Marketing leads
          </h1>
          <p className="text-sm text-admin-subtle">
            Shipping estimates made by guests and users, and whether they turned
            into a shipment.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/dashboard/emails?tab=send">
            <Mail className="size-4" />
            Email lead group
          </Link>
        </Button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[260px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-admin-muted" />
          <Input
            type="search"
            placeholder="Email, phone, name or guest ID"
            aria-label="Search leads"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
      </div>

      {/* Leads Table Card */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[320px]">Customer / guest</TableHead>
              <TableHead>Route</TableHead>
              <TableHead numeric>Weight</TableHead>
              <TableHead numeric>Best price</TableHead>
              <TableHead>Conversion</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="w-24 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-44 text-center">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Loader2 className="size-6 animate-spin text-primary" />
                    <p className="text-sm text-admin-subtle">
                      Loading estimates…
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : leads.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-44 text-center">
                  <div className="flex flex-col items-center justify-center gap-1.5 text-admin-muted">
                    <FileText className="size-8 opacity-40" />
                    <p className="text-sm font-medium">
                      No shipping estimates found.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              leads.map((lead) => {
                const bestRate = lead.rates?.[0];
                const isConverted =
                  lead.converted || !!findShipmentForEstimate(lead, shipments);

                return (
                  <TableRow
                    key={lead.id}
                    className="group cursor-pointer"
                    onClick={() => setSelectedEstimate(lead)}
                  >
                    <TableCell>
                      <div className="flex items-start gap-2.5">
                        {lead.user ? (
                          <UserIcon
                            className="mt-0.5 size-4 shrink-0 text-primary"
                            aria-label="Registered user"
                          />
                        ) : (
                          <Eye
                            className="mt-0.5 size-4 shrink-0 text-admin-muted"
                            aria-label="Guest"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="truncate max-w-[260px] text-sm font-bold text-admin-ink">
                            {lead.user?.name || lead.email || "Guest user"}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            {lead.user?.userCode ? (
                              <div
                                className="flex items-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <span className="font-mono text-xs text-admin-subtle">
                                  {lead.user.userCode}
                                </span>
                                <CopyButton
                                  text={lead.user.userCode}
                                  tooltipText="Copy user code"
                                  className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100"
                                />
                              </div>
                            ) : (
                              <div
                                className="flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Badge variant="violet">Guest</Badge>
                                {lead.email && (
                                  <div className="flex items-center gap-1">
                                    <span className="max-w-[160px] truncate text-xs text-admin-subtle">
                                      {lead.email}
                                    </span>
                                    <CopyButton
                                      text={lead.email}
                                      tooltipText="Copy email"
                                      className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100"
                                    />
                                  </div>
                                )}
                                {!lead.email && lead.guestId && (
                                  <span className="font-mono text-xs text-admin-muted">
                                    {lead.guestId.slice(0, 8)}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-admin-strong">
                      {lead.pickupLocation.city},{" "}
                      {lead.pickupLocation.countryCode} →{" "}
                      {lead.dropoffLocation.city},{" "}
                      {lead.dropoffLocation.countryCode}
                    </TableCell>
                    <TableCell numeric className="text-sm text-admin-strong">
                      {lead.weight.value} {lead.weight.units}
                    </TableCell>
                    <TableCell
                      numeric
                      className="text-sm font-bold text-admin-ink"
                    >
                      {bestRate
                        ? formatCurrency(
                            bestRate.currency,
                            bestRate.actualPrice,
                          )
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {isConverted ? (
                        <Badge variant="success">Converted to shipment</Badge>
                      ) : (
                        <Badge variant="neutral">Not converted</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-admin-subtle">
                      {formatDateTime(lead.createdAt)}
                    </TableCell>
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Open estimate"
                          onClick={() => setSelectedEstimate(lead)}
                        >
                          <Eye className="size-4" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="More actions"
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => setSelectedEstimate(lead)}
                            >
                              <FileText className="mr-2 size-4" />
                              View details
                            </DropdownMenuItem>
                            {lead.user?.userCode && (
                              <DropdownMenuItem
                                onClick={() => {
                                  navigator.clipboard.writeText(
                                    lead.user!.userCode,
                                  );
                                }}
                              >
                                <Copy className="mr-2 size-4" />
                                Copy user code
                              </DropdownMenuItem>
                            )}
                            {!lead.user && lead.email && (
                              <DropdownMenuItem
                                onClick={() => {
                                  navigator.clipboard.writeText(lead.email!);
                                }}
                              >
                                <Copy className="mr-2 size-4" />
                                Copy guest email
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              className="text-danger-fg focus:text-danger-fg"
                              onClick={() => setLeadToDelete(lead.id)}
                            >
                              <Trash2 className="mr-2 size-4" />
                              Delete lead
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        <Pager
          page={page}
          pagination={pagination}
          onPageChange={setPage}
          isLoading={isLoading}
          pageSize={limit}
          onPageSizeChange={(val) => {
            setLimit(val);
            setPage(1);
          }}
          pageSizeOptions={[10, 20, 30, 50]}
        />
      </Card>

      {/* Detail Sheet */}
      <EstimateDetailSheet
        estimate={selectedEstimate}
        open={!!selectedEstimate}
        onOpenChange={(open) => !open && setSelectedEstimate(null)}
        linkedShipment={linkedShipment}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={!!leadToDelete}
        onOpenChange={(open) => !open && setLeadToDelete(null)}
        title="Delete Shipping Estimate?"
        description="This will permanently remove this record from the marketing leads list. This action cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (leadToDelete) {
            deleteLead(leadToDelete);
            setLeadToDelete(null);
          }
        }}
      />
    </div>
  );
}
