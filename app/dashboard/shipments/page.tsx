"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  useShipments,
  useDeleteShipment,
  useBulkDeleteShipments,
} from "@/hooks/shipments/use-shipments";
import { useUserLeads } from "@/hooks/leads/use-leads";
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
import { StatusBadge } from "@/components/ui/status-badge";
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
  Package,
  Plus,
  Search,
  Truck,
  MoreHorizontal,
  FileText,
  Trash2,
  Copy,
  ChevronRight,
} from "lucide-react";
import CopyButton from "@/components/ui/copy-button";
import ShipmentDetailSheet from "@/components/shipments/shipment-detail-sheet";
import { Checkbox } from "@/components/ui/checkbox";
import { BulkDeleteBar } from "@/components/admin/bulk-delete-bar";
import type { AdminShipment } from "@/types/admin-user-resources";
import { formatDateTime } from "@/utils/format-date";
import { findEstimateForShipment } from "@/utils/estimate-shipment-correlation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getShipmentStatusOptions,
  isMultiLegStatus,
} from "@/lib/shipment-status";

export default function ShipmentsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [limit, setLimit] = useState(20);
  const [status, setStatus] = useState<string>("ALL");

  // Detail Sheet State
  const [selectedShipment, setSelectedShipment] =
    useState<AdminShipment | null>(null);

  const { data: responseData, isLoading } = useShipments({
    page,
    limit,
    search: debouncedSearch,
    status: status === "ALL" ? undefined : status,
  });

  const shipments = responseData?.data ?? [];
  const pagination = responseData?.pagination;

  // Staff alert emails link to `?shipment=<id>`. The id is searched for (the
  // server matches it exactly) and its detail sheet opens once it loads.
  const [deepLinkId, setDeepLinkId] = useState<string | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("shipment");
    if (!id) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the URL once on mount
    setDeepLinkId(id);
    setSearch(id);
  }, []);
  const deepLinked = deepLinkId
    ? shipments.find((s) => s.id === deepLinkId)
    : undefined;
  if (deepLinked) {
    setDeepLinkId(null);
    setSelectedShipment(deepLinked);
  }

  const { mutate: deleteShipment, isPending: isDeleting } = useDeleteShipment();
  const { mutate: bulkDelete, isPending: isBulkDeleting } =
    useBulkDeleteShipments();

  const [shipmentToDelete, setShipmentToDelete] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBulkDelete, setShowBulkDelete] = useState(false);

  // Selection Logic
  const allIds = shipments.map((s) => s.id);
  const isAllSelected =
    shipments.length > 0 && allIds.every((id) => selectedIds.includes(id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds((prev) => prev.filter((id) => !allIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...allIds])));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleBulkDelete = (force: boolean) => {
    bulkDelete({ ids: selectedIds, force });
    setShowBulkDelete(false);
    setSelectedIds([]);
  };

  const handleSingleDelete = (force: boolean) => {
    if (shipmentToDelete) {
      deleteShipment({ id: shipmentToDelete, force });
      setShipmentToDelete(null);
    }
  };

  /**
   * Fetch leads for the selected shipment to show correlation.
   * Since we're in a global list, we fetch on-demand for the selected user.
   */
  const { data: leadsData } = useUserLeads({
    userId: selectedShipment?.user.id ?? "",
    page: 1,
    limit: 100,
  });

  const linkedEstimate = useMemo(
    () =>
      selectedShipment && leadsData?.data
        ? findEstimateForShipment(selectedShipment, leadsData.data)
        : null,
    [selectedShipment, leadsData],
  );

  const statusOptions = useMemo(() => getShipmentStatusOptions(), []);

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[13px] font-medium text-muted-foreground">
            Operations
          </span>
          <h1 className="flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-[-0.02em] text-admin-ink">
            <Package className="size-6 text-primary" />
            Shipments
          </h1>
        </div>
        <Button asChild>
          <Link href="/dashboard/shipments/new">
            <Plus className="size-4" />
            Create shipment
          </Link>
        </Button>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Tracking, user name, email or user code"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <Select
          value={status}
          onValueChange={(val) => {
            setStatus(val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[220px]">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">
              All statuses ({statusOptions.length})
            </SelectItem>
            {statusOptions.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Inline bulk action bar */}
      <BulkDeleteBar
        inline
        selectedCount={selectedIds.length}
        resourceName="Shipments"
        onDelete={() => setShowBulkDelete(true)}
        onClear={() => setSelectedIds([])}
      />

      {/* Shipments table */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  aria-label="Select all shipments"
                  checked={isAllSelected}
                  onChange={toggleSelectAll}
                  className="translate-y-[2px]"
                />
              </TableHead>
              <TableHead>Tracking #</TableHead>
              <TableHead>User / customer</TableHead>
              <TableHead>Route</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead numeric>Amount</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="w-16">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Loader2 className="size-7 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">
                      Loading shipments…
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : shipments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Truck className="size-10 opacity-25" />
                    <p>No shipments found matching your criteria.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              shipments.map((shipment) => {
                const isSelected = selectedIds.includes(shipment.id);
                const hubRouted = isMultiLegStatus(shipment.shipmentStatus);

                return (
                  <TableRow
                    key={shipment.id}
                    data-state={isSelected ? "selected" : undefined}
                    className="group cursor-pointer"
                    onClick={() => setSelectedShipment(shipment)}
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        aria-label={`Select ${shipment.customTrackingNumber}`}
                        checked={isSelected}
                        onChange={() => toggleSelectRow(shipment.id)}
                        className="translate-y-[2px]"
                      />
                    </TableCell>
                    <TableCell>
                      <div
                        className="flex items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedShipment(shipment)}
                          className="font-mono text-[13px] font-bold text-primary hover:text-brand-blue-hover hover:underline"
                        >
                          {shipment.customTrackingNumber}
                        </button>
                        <CopyButton
                          text={shipment.customTrackingNumber}
                          tooltipText="Copy tracking #"
                          className="size-6 opacity-60 transition-opacity group-hover:opacity-100"
                        />
                        {hubRouted && (
                          <Badge variant="violet">Hub-routed</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-admin-ink">
                          {shipment.user.name}
                        </span>
                        <div
                          className="flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="font-mono text-xs text-muted-foreground">
                            {shipment.user.userCode}
                          </span>
                          <CopyButton
                            text={shipment.user.userCode}
                            className="size-4 opacity-0 transition-opacity group-hover:opacity-100"
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-admin-ink">
                          {shipment.pickupAddress.city},{" "}
                          {shipment.pickupAddress.countryCode} →{" "}
                          {shipment.dropoffAddress.city},{" "}
                          {shipment.dropoffAddress.countryCode}
                        </span>
                        {shipment.carrier?.name && (
                          <span className="text-xs text-muted-foreground">
                            {shipment.carrier.name}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={shipment.shipmentStatus} small />
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={shipment.paymentStatus}
                        kind="payment"
                        variant="soft"
                        small
                      />
                    </TableCell>
                    <TableCell numeric className="font-semibold text-admin-ink">
                      {shipment.actualPrice} {shipment.currency}
                    </TableCell>
                    <TableCell className="text-[13px] text-muted-foreground">
                      {formatDateTime(shipment.createdAt)}
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`More actions for ${shipment.customTrackingNumber}`}
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => setSelectedShipment(shipment)}
                            >
                              <FileText className="mr-2 size-4" />
                              View details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                navigator.clipboard.writeText(
                                  shipment.customTrackingNumber,
                                );
                              }}
                            >
                              <Copy className="mr-2 size-4" />
                              Copy tracking #
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                navigator.clipboard.writeText(
                                  shipment.user.userCode,
                                );
                              }}
                            >
                              <Copy className="mr-2 size-4" />
                              Copy user code
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-danger focus:text-danger"
                              onClick={() => setShipmentToDelete(shipment.id)}
                            >
                              <Trash2 className="mr-2 size-4" />
                              Delete shipment
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <Button
                          variant="outline"
                          size="icon-sm"
                          aria-label={`Open ${shipment.customTrackingNumber}`}
                          onClick={() => setSelectedShipment(shipment)}
                        >
                          <ChevronRight className="size-4" />
                        </Button>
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
          onPageSizeChange={(next) => {
            setLimit(next);
            setPage(1);
          }}
          pageSizeOptions={[10, 20, 30, 50]}
        />
      </Card>

      {/* Detail Sheet (modals for actions are managed internally) */}
      <ShipmentDetailSheet
        shipment={selectedShipment}
        open={!!selectedShipment}
        onOpenChange={(open) => !open && setSelectedShipment(null)}
        linkedEstimate={linkedEstimate}
      />

      <ConfirmDialog
        open={!!shipmentToDelete}
        onOpenChange={(open) => !open && setShipmentToDelete(null)}
        title="Delete Shipment?"
        description="This will permanently remove this shipment. Use force delete to cascade remove linked records."
        resourceName="Shipment"
        destructive
        enableForce
        onConfirm={handleSingleDelete}
        isLoading={isDeleting}
      />

      <ConfirmDialog
        open={showBulkDelete}
        onOpenChange={(open) => setShowBulkDelete(open)}
        title={`Delete ${selectedIds.length} Shipments?`}
        description={`This will permanently remove ${selectedIds.length} selected shipments. Advanced deletion will bypass safety checks.`}
        resourceName="Shipments"
        destructive
        enableForce
        onConfirm={handleBulkDelete}
        isLoading={isBulkDeleting}
      />
    </div>
  );
}
