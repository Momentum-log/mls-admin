"use client";

import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useUsers, useVerifyUser } from "@/hooks/users/use-users";
import { useUserShipments } from "@/hooks/shipments/use-shipments";
import { useUserLeads } from "@/hooks/leads/use-leads";
import { formatDate, formatRelativeTime } from "@/utils/format-date";
import {
  findEstimateForShipment,
  findShipmentForEstimate,
} from "@/utils/estimate-shipment-correlation";
import CopyButton from "@/components/ui/copy-button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { BillingProfileCard } from "@/components/vat/billing-profile-card";
import ShipmentDetailSheet from "@/components/shipments/shipment-detail-sheet";
import EstimateDetailSheet from "@/components/shipments/estimate-detail-sheet";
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
import type { AdminShipment, AdminLead } from "@/types/admin-user-resources";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle,
  ChevronRight,
  FileText,
  Loader2,
  Mail,
  Package,
  Phone,
  Plus,
  Target,
  User as UserIcon,
} from "lucide-react";

function getStatusVariant(
  status: string,
): "success" | "warning" | "danger" | "neutral" {
  switch (status) {
    case "ACTIVE":
      return "success";
    case "FLAGGED":
    case "WARNED":
      return "warning";
    case "BANNED":
      return "danger";
    default:
      return "neutral";
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case "ACTIVE":
      return "Active";
    case "FLAGGED":
      return "Flagged";
    case "WARNED":
      return "Warned";
    case "BANNED":
      return "Banned";
    default:
      return status;
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Formats a city-to-city route string from shipment pickup/dropoff addresses.
 */
function formatRoute(
  pickup: { city: string; countryCode: string },
  dropoff: { city: string; countryCode: string },
): string {
  return `${pickup.city}, ${pickup.countryCode} → ${dropoff.city}, ${dropoff.countryCode}`;
}

/**
 * User details page. Identified by userCode in the URL.
 * Displays identity header, profile & billing cards, and recent shipments & estimates.
 */
export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const userCode = params.id as string;

  const { data: usersData, isLoading: isUserLoading } = useUsers({
    search: userCode,
    limit: 1,
  });
  const user = usersData?.users.find((u) => u.userCode === userCode) || null;
  const { mutate: verifyUser } = useVerifyUser();

  const [showVerifyDialog, setShowVerifyDialog] = useState(false);
  const [selectedShipment, setSelectedShipment] =
    useState<AdminShipment | null>(null);
  const [selectedEstimate, setSelectedEstimate] = useState<AdminLead | null>(
    null,
  );

  /** Fetch the five most recent shipments once we know the user id. */
  const { data: shipmentsData, isLoading: shipmentsLoading } = useUserShipments(
    {
      userId: user?.id ?? "",
      page: 1,
      limit: 5,
    },
  );

  /** Fetch the five most recent leads (estimates) once we know the user id. */
  const { data: leadsData, isLoading: leadsLoading } = useUserLeads({
    userId: user?.id ?? "",
    page: 1,
    limit: 5,
  });

  const handleVerify = () => {
    if (!user) return;
    verifyUser(user.id);
    setShowVerifyDialog(false);
  };

  /** Resolved shipment & lead arrays from the `data` wrapper. */
  const shipments = useMemo(() => shipmentsData?.data ?? [], [shipmentsData]);
  const leads = useMemo(() => leadsData?.data ?? [], [leadsData]);

  /** Compute correlation for the currently selected shipment or estimate. */
  const linkedEstimate = useMemo(
    () =>
      selectedShipment
        ? findEstimateForShipment(selectedShipment, leads)
        : null,
    [selectedShipment, leads],
  );

  const linkedShipment = useMemo(
    () =>
      selectedEstimate
        ? findShipmentForEstimate(selectedEstimate, shipments)
        : null,
    [selectedEstimate, shipments],
  );

  if (isUserLoading) {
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
        <div className="flex items-center gap-3.5">
          <span
            aria-hidden="true"
            className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-lg font-extrabold text-primary-foreground"
          >
            {getInitials(user.name)}
          </span>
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
              <span className="font-mono text-admin-subtle">
                {user.userCode || user.id}
              </span>
            </nav>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[26px] leading-[32px] font-bold tracking-[-0.02em] text-admin-ink">
                {user.name}
              </h1>
              <Badge variant={getStatusVariant(user.status)}>
                {getStatusLabel(user.status)}
              </Badge>
            </div>
            <p className="text-sm text-admin-subtle">
              {user.email} · joined {formatDate(user.createdAt)} · last active{" "}
              {user.lastActiveAt ? formatRelativeTime(user.lastActiveAt) : "—"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild>
            <Link
              href={`/dashboard/emails?to=${encodeURIComponent(user.email)}`}
            >
              <Mail className="size-4" />
              Email this customer
            </Link>
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              router.push(
                `/dashboard/shipments/new?userCode=${user.userCode || user.id}`,
              )
            }
          >
            <Plus className="size-4" />
            Create shipment
          </Button>
          {!user.is_verified && (
            <Button
              variant="outline"
              onClick={() => setShowVerifyDialog(true)}
            >
              <CheckCircle className="size-4" />
              Verify user
            </Button>
          )}
        </div>
      </div>

      {/* Profile + Billing Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              <UserIcon className="size-4 text-primary" />
              Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[120px_1fr] gap-x-4 gap-y-3 text-sm">
              <dt className="font-medium text-admin-muted">Contact</dt>
              <dd className="font-semibold text-admin-ink">{user.name}</dd>

              <dt className="font-medium text-admin-muted">Email</dt>
              <dd className="flex flex-wrap items-center gap-1.5 text-admin-ink">
                <span>{user.email}</span>
                {user.is_verified ? (
                  <Badge variant="success">
                    <BadgeCheck className="size-3" />
                    Verified
                  </Badge>
                ) : (
                  <Badge variant="warning">
                    <AlertCircle className="size-3" />
                    Unverified
                  </Badge>
                )}
                <CopyButton text={user.email} tooltipText="Copy email" />
              </dd>

              <dt className="font-medium text-admin-muted">Phone</dt>
              <dd className="flex items-center gap-1.5">
                {user.is_phone_verified ? (
                  <Badge variant="success">
                    <Phone className="size-3" />
                    Verified
                  </Badge>
                ) : (
                  <Badge variant="neutral">Not verified</Badge>
                )}
              </dd>

              {user.userCode && (
                <>
                  <dt className="font-medium text-admin-muted">User code</dt>
                  <dd className="flex items-center gap-1.5 font-mono text-[13px] text-admin-strong">
                    <span>{user.userCode}</span>
                    <CopyButton
                      text={user.userCode}
                      tooltipText="Copy user code"
                    />
                  </dd>
                </>
              )}

              <dt className="font-medium text-admin-muted">User ID</dt>
              <dd className="flex items-center gap-1.5 font-mono text-xs text-admin-subtle">
                <span className="truncate">{user.id}</span>
                <CopyButton text={user.id} tooltipText="Copy ID" />
              </dd>

              {user.status === "BANNED" && (
                <>
                  <dt className="font-medium text-admin-muted">Ban type</dt>
                  <dd>
                    <Badge variant="danger">{user.banType}</Badge>
                  </dd>
                </>
              )}

              <dt className="font-medium text-admin-muted">Joined</dt>
              <dd className="text-admin-strong">
                {formatDate(user.createdAt)}
              </dd>

              <dt className="font-medium text-admin-muted">Last login</dt>
              <dd className="text-admin-subtle">
                {user.lastLoginAt ? formatRelativeTime(user.lastLoginAt) : "—"}
              </dd>

              <dt className="font-medium text-admin-muted">Last active</dt>
              <dd className="text-admin-subtle">
                {user.lastActiveAt
                  ? formatRelativeTime(user.lastActiveAt)
                  : "—"}
              </dd>
            </dl>
          </CardContent>
        </Card>

        <BillingProfileCard userId={user.id} />
      </div>

      {/* Recent Shipments + Recent Estimates */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Recent Shipments Card */}
        <Card className="overflow-hidden lg:col-span-7">
          <CardHeader>
            <CardTitle>
              <Package className="size-4 text-primary" />
              Recent shipments
            </CardTitle>
            <CardAction>
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/dashboard/users/${userCode}/shipments`}>
                  See all
                  <ChevronRight className="size-3.5" />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="p-0">
            {shipmentsLoading ? (
              <div className="flex h-36 items-center justify-center">
                <Loader2 className="size-5 animate-spin text-primary" />
              </div>
            ) : shipments.length === 0 ? (
              <div className="flex h-36 flex-col items-center justify-center gap-1.5 text-admin-muted">
                <Package className="size-7 opacity-40" />
                <p className="text-sm">No shipments yet.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tracking #</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Carrier</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shipments.map((shipment) => (
                    <TableRow
                      key={shipment.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedShipment(shipment)}
                    >
                      <TableCell>
                        <span className="font-mono text-[13px] font-semibold text-admin-ink">
                          {shipment.customTrackingNumber}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={shipment.shipmentStatus} small />
                      </TableCell>
                      <TableCell className="text-sm text-admin-strong">
                        {shipment.carrier?.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-sm text-admin-subtle">
                        {formatDate(shipment.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Recent Estimates Card */}
        <Card className="overflow-hidden lg:col-span-5">
          <CardHeader>
            <CardTitle>
              <Target className="size-4 text-primary" />
              Recent estimates
            </CardTitle>
            <CardAction>
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/dashboard/users/${userCode}/estimates`}>
                  See all
                  <ChevronRight className="size-3.5" />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="p-0">
            {leadsLoading ? (
              <div className="flex h-36 items-center justify-center">
                <Loader2 className="size-5 animate-spin text-primary" />
              </div>
            ) : leads.length === 0 ? (
              <div className="flex h-36 flex-col items-center justify-center gap-1.5 text-admin-muted">
                <FileText className="size-7 opacity-40" />
                <p className="text-sm">No shipping estimates yet.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Route</TableHead>
                    <TableHead numeric>Weight</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leads.map((lead) => (
                    <TableRow
                      key={lead.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedEstimate(lead)}
                    >
                      <TableCell className="text-xs font-medium text-admin-ink">
                        {formatRoute(lead.pickupLocation, lead.dropoffLocation)}
                      </TableCell>
                      <TableCell numeric className="text-sm text-admin-strong">
                        {lead.weight.value} {lead.weight.units}
                      </TableCell>
                      <TableCell>
                        {lead.converted ? (
                          <Badge variant="success">Converted</Badge>
                        ) : (
                          <Badge variant="neutral">Open</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-admin-subtle">
                        {formatDate(lead.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Verify Confirmation Dialog */}
      <ConfirmDialog
        open={showVerifyDialog}
        onOpenChange={setShowVerifyDialog}
        title="Manually Verify User"
        description={`This will mark ${user.name}'s email as verified. This action cannot be undone.`}
        confirmLabel="Verify"
        onConfirm={handleVerify}
      />

      {/* Detail Sheets */}
      <ShipmentDetailSheet
        shipment={selectedShipment}
        open={!!selectedShipment}
        onOpenChange={(open) => !open && setSelectedShipment(null)}
        linkedEstimate={linkedEstimate}
      />
      <EstimateDetailSheet
        estimate={selectedEstimate}
        open={!!selectedEstimate}
        onOpenChange={(open) => !open && setSelectedEstimate(null)}
        linkedShipment={linkedShipment}
      />
    </div>
  );
}
