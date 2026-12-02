"use client";

import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useUsers } from "@/hooks/users/use-users";
import { useUserShipments } from "@/hooks/shipments/use-shipments";
import { useUserLeads } from "@/hooks/leads/use-leads";
import { findEstimateForShipment } from "@/utils/estimate-shipment-correlation";
import { formatDate } from "@/utils/format-date";
import UserInfoHeader from "@/components/users/user-info-header";
import CopyButton from "@/components/ui/copy-button";
import ShipmentDetailSheet from "@/components/shipments/shipment-detail-sheet";
import { Pager } from "@/components/admin/pager";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import type { AdminShipment } from "@/types/admin-user-resources";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronRight, Loader2, Package } from "lucide-react";

/** Items per page for the paginated table. */
const PAGE_SIZE = 10;

/**
 * "See All" page for a user's shipments.
 * Route: /dashboard/users/[id]/shipments
 */
export default function UserShipmentsPage() {
  const params = useParams();
  const router = useRouter();
  const userCode = params.id as string;
  const [page, setPage] = useState(1);
  const [selectedShipment, setSelectedShipment] =
    useState<AdminShipment | null>(null);

  const { data: usersData, isLoading: userLoading } = useUsers({
    search: userCode,
    limit: 1,
  });
  const user = usersData?.users.find((u) => u.userCode === userCode) || null;

  const { data: responseData, isLoading } = useUserShipments({
    userId: user?.id ?? "",
    page,
    limit: PAGE_SIZE,
  });

  /** Fetch all estimates for this user (for correlation lookups). */
  const { data: estimatesData } = useUserLeads({
    userId: user?.id ?? "",
    page: 1,
    limit: 100,
  });

  const shipments = responseData?.data ?? [];
  const pagination = responseData?.pagination;

  /**
   * Compute correlation for the selected shipment.
   * Must stay above early returns so hook count stays stable across renders.
   */
  const linkedEstimate = useMemo(
    () =>
      selectedShipment
        ? findEstimateForShipment(selectedShipment, estimatesData?.data ?? [])
        : null,
    [selectedShipment, estimatesData],
  );

  if (userLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="size-4" />
          Back
        </Button>
        <Card className="p-8 text-center text-admin-subtle">
          User not found.
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1 text-xs font-semibold text-admin-muted"
          >
            <Link
              href="/dashboard/users"
              className="text-primary hover:underline"
            >
              Users
            </Link>
            <ChevronRight className="size-3.5" />
            <Link
              href={`/dashboard/users/${userCode}`}
              className="font-mono text-primary hover:underline"
            >
              {user.userCode || userCode}
            </Link>
            <ChevronRight className="size-3.5" />
            <span className="text-admin-subtle">Shipments</span>
          </nav>
          <h1 className="flex items-center gap-2.5 text-[26px] leading-[32px] font-bold tracking-[-0.02em] text-admin-ink">
            <Package className="size-6 text-primary" />
            User shipments
          </h1>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link href={`/dashboard/users/${userCode}`}>
            <ArrowLeft className="size-4" />
            Back to user
          </Link>
        </Button>
      </div>

      {/* Compact user header */}
      <UserInfoHeader user={user} />

      {/* Shipments table */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tracking #</TableHead>
              <TableHead>Carrier</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-36 text-center">
                  <Loader2 className="mx-auto size-6 animate-spin text-primary" />
                </TableCell>
              </TableRow>
            ) : shipments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-36 text-center">
                  <div className="flex flex-col items-center justify-center gap-1.5 text-admin-muted">
                    <Package className="size-7 opacity-40" />
                    <p className="text-sm">No shipments found for this user.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              shipments.map((shipment) => (
                <TableRow
                  key={shipment.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedShipment(shipment)}
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedShipment(shipment)}
                        className="font-mono text-[13px] font-semibold text-primary hover:underline"
                      >
                        {shipment.customTrackingNumber}
                      </button>
                      <CopyButton
                        text={shipment.customTrackingNumber}
                        tooltipText="Copy tracking #"
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-admin-strong">
                    {shipment.carrier?.name ?? "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={shipment.shipmentStatus} small />
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      kind="payment"
                      status={shipment.paymentStatus}
                      small
                    />
                  </TableCell>
                  <TableCell className="text-sm text-admin-subtle">
                    {formatDate(shipment.createdAt)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <Pager
          page={page}
          pagination={pagination}
          onPageChange={setPage}
          isLoading={isLoading}
        />
      </Card>

      {/* Detail Sheet */}
      <ShipmentDetailSheet
        shipment={selectedShipment}
        open={!!selectedShipment}
        onOpenChange={(open) => !open && setSelectedShipment(null)}
        linkedEstimate={linkedEstimate}
      />
    </div>
  );
}
