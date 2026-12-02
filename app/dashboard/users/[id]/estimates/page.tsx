"use client";

import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useUsers } from "@/hooks/users/use-users";
import { useUserLeads } from "@/hooks/leads/use-leads";
import { useUserShipments } from "@/hooks/shipments/use-shipments";
import { findShipmentForEstimate } from "@/utils/estimate-shipment-correlation";
import { formatDate } from "@/utils/format-date";
import { formatCurrency } from "@/utils/format-currency";
import UserInfoHeader from "@/components/users/user-info-header";
import EstimateDetailSheet from "@/components/shipments/estimate-detail-sheet";
import { Pager } from "@/components/admin/pager";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AdminLead } from "@/types/admin-user-resources";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  ChevronRight,
  FileText,
  Loader2,
  Target,
} from "lucide-react";

/** Items per page for the paginated table. */
const PAGE_SIZE = 10;

/**
 * Formats a route from pickup/dropoff location objects.
 */
function formatRoute(
  pickup: { city: string; countryCode: string },
  dropoff: { city: string; countryCode: string },
): string {
  return `${pickup.city}, ${pickup.countryCode} → ${dropoff.city}, ${dropoff.countryCode}`;
}

/**
 * "See All" page for a user's shipping estimates (leads).
 * Route: /dashboard/users/[id]/estimates
 */
export default function UserEstimatesPage() {
  const params = useParams();
  const router = useRouter();
  const userCode = params.id as string;
  const [page, setPage] = useState(1);
  const [selectedEstimate, setSelectedEstimate] = useState<AdminLead | null>(
    null,
  );

  const { data: usersData, isLoading: userLoading } = useUsers({
    search: userCode,
    limit: 1,
  });
  const user = usersData?.users.find((u) => u.userCode === userCode) || null;

  const { data: responseData, isLoading } = useUserLeads({
    userId: user?.id ?? "",
    page,
    limit: PAGE_SIZE,
  });

  /** Fetch all shipments for this user (for correlation lookups). */
  const { data: shipmentsData } = useUserShipments({
    userId: user?.id ?? "",
    page: 1,
    limit: 100,
  });

  const leads = responseData?.data ?? [];
  const pagination = responseData?.pagination;

  /**
   * Compute correlation for the selected estimate.
   * Must stay above early returns so hook count stays stable across renders.
   */
  const linkedShipment = useMemo(
    () =>
      selectedEstimate
        ? findShipmentForEstimate(selectedEstimate, shipmentsData?.data ?? [])
        : null,
    [selectedEstimate, shipmentsData],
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
            <span className="text-admin-subtle">Estimates</span>
          </nav>
          <h1 className="flex items-center gap-2.5 text-[26px] leading-[32px] font-bold tracking-[-0.02em] text-admin-ink">
            <Target className="size-6 text-primary" />
            User shipping estimates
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

      {/* Estimates table */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Route</TableHead>
              <TableHead numeric>Weight</TableHead>
              <TableHead numeric>Best price</TableHead>
              <TableHead>Conversion</TableHead>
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
            ) : leads.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-36 text-center">
                  <div className="flex flex-col items-center justify-center gap-1.5 text-admin-muted">
                    <FileText className="size-7 opacity-40" />
                    <p className="text-sm">
                      No shipping estimates found for this user.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              leads.map((lead) => {
                const bestRate = lead.rates?.[0];
                const priceDisplay = bestRate
                  ? formatCurrency(bestRate.currency, bestRate.actualPrice)
                  : "—";

                return (
                  <TableRow
                    key={lead.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedEstimate(lead)}
                  >
                    <TableCell className="text-sm font-medium text-admin-ink">
                      {formatRoute(lead.pickupLocation, lead.dropoffLocation)}
                    </TableCell>
                    <TableCell numeric className="text-sm text-admin-strong">
                      {lead.weight.value} {lead.weight.units}
                    </TableCell>
                    <TableCell
                      numeric
                      className="text-sm font-bold text-admin-ink"
                    >
                      {priceDisplay}
                    </TableCell>
                    <TableCell>
                      {lead.converted ? (
                        <Badge variant="success">Converted to shipment</Badge>
                      ) : (
                        <Badge variant="neutral">Not converted</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-admin-subtle">
                      {formatDate(lead.createdAt)}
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
        />
      </Card>

      {/* Detail Sheet */}
      <EstimateDetailSheet
        estimate={selectedEstimate}
        open={!!selectedEstimate}
        onOpenChange={(open) => !open && setSelectedEstimate(null)}
        linkedShipment={linkedShipment}
      />
    </div>
  );
}
