"use client";

import Link from "next/link";
import { useDashboardStats } from "@/hooks/dashboard/use-dashboard";
import { useShipments } from "@/hooks/shipments/use-shipments";
import { useLeads } from "@/hooks/leads/use-leads";
import { useUsers } from "@/hooks/users/use-users";
import { usePermissions } from "@/hooks/use-permissions";
import { useFulfilmentQueue } from "@/hooks/admin/use-fulfilment";
import { useVatReviews } from "@/hooks/admin/use-vat";
import { useNewContactCount } from "@/hooks/admin/use-contact-messages";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import CopyButton from "@/components/ui/copy-button";
import { formatDateTime } from "@/utils/format-date";
import { cn } from "@/lib/utils";
import {
  Users,
  Package,
  Banknote,
  Truck,
  Loader2,
  ChevronRight,
  Mail,
  UserPlus,
  Inbox,
  ClipboardList,
  ShieldCheck,
  MessageSquare,
} from "lucide-react";

/**
 * Formats a single currency amount with its proper locale and symbol.
 */
function formatCurrencyAmount(currency: string, amount: number): string {
  const locale =
    currency === "PLN" ? "pl-PL" : currency === "NGN" ? "en-NG" : "en-IE";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
}

/** Currencies customers pay in; each is shown on its own, never summed. */
const REVENUE_CURRENCIES = ["PLN", "EUR", "NGN"];

export default function DashboardPage() {
  const { hasPermission } = usePermissions();
  const { data: stats, isLoading: statsLoading } = useDashboardStats();

  // Live queue counts backed by real existing endpoints (permission-gated)
  const canReadShipments = hasPermission("shipment:read");
  const canReadLeads = hasPermission("leads:read");
  const canReadUsers = hasPermission("user:read");
  const canReadStaff = hasPermission("staff:read");
  const canReadInquiries = hasPermission("inquiries:read");

  const { data: fulfilmentQueue, isLoading: fulfilmentLoading } =
    useFulfilmentQueue(canReadShipments);
  const { data: vatReviews, isLoading: vatLoading } = useVatReviews(
    "OPEN",
    canReadStaff,
  );
  const { data: newMessages, isLoading: messagesLoading } =
    useNewContactCount(canReadInquiries);

  // Recent lists (permission-gated so restricted roles never trigger 403s)
  const { data: recentShipmentsData, isLoading: shipmentsLoading } =
    useShipments({ page: 1, limit: 6 }, { enabled: canReadShipments });
  const { data: recentLeadsData, isLoading: leadsLoading } = useLeads(
    { page: 1, limit: 5 },
    { enabled: canReadLeads },
  );
  const { data: recentUsersData, isLoading: usersLoading } = useUsers(
    { page: 1, limit: 5 },
    { enabled: canReadUsers },
  );

  // PLN, EUR and NGN always show (0 until earned), then any other currency.
  const revenueEntries = stats
    ? [
        ...REVENUE_CURRENCIES.map(
          (curr) => [curr, stats.revenue[curr] ?? 0] as [string, number],
        ),
        ...Object.entries(stats.revenue).filter(
          ([curr]) => curr !== "LMP" && !REVENUE_CURRENCIES.includes(curr),
        ),
      ]
    : [];

  const attentionQueues = [
    canReadShipments
      ? {
          label: "Labels to prepare",
          count: fulfilmentQueue?.count ?? 0,
          loading: fulfilmentLoading,
          meta: "Manual fulfilment queue",
          href: "/dashboard/fulfilment",
          icon: ClipboardList,
        }
      : null,
    canReadStaff
      ? {
          label: "VAT reviews open",
          count: vatReviews?.openCount ?? 0,
          loading: vatLoading,
          meta: "Orders requiring VAT check",
          href: "/dashboard/vat-reviews",
          icon: ShieldCheck,
        }
      : null,
    canReadInquiries
      ? {
          label: "New messages",
          count: newMessages ?? 0,
          loading: messagesLoading,
          meta: "Unread contact-form inbox",
          href: "/dashboard/messages",
          icon: MessageSquare,
        }
      : null,
  ].filter((q): q is NonNullable<typeof q> => q !== null);

  const totalWaiting = attentionQueues.reduce((sum, q) => sum + q.count, 0);

  return (
    <div className="flex flex-col gap-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] leading-8 font-bold tracking-[-0.02em] text-admin-ink">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {attentionQueues.length > 0
              ? `${totalWaiting} item${totalWaiting === 1 ? "" : "s"} waiting across ${attentionQueues.length} active queue${attentionQueues.length === 1 ? "" : "s"}`
              : "Overview of Momentum Logistics operations"}
          </p>
        </div>

        {canReadShipments && (
          <Button asChild>
            <Link href="/dashboard/shipments">
              <Package className="h-4 w-4" aria-hidden="true" />
              View shipments
            </Link>
          </Button>
        )}
      </div>

      {/* Needs Attention Queue Strip (only real backed queues) */}
      {attentionQueues.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-bold text-admin-ink">
              <Inbox className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
              Needs attention
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {attentionQueues.map((q) => {
              const hasItems = q.count > 0;
              return (
                <Link
                  key={q.href}
                  href={q.href}
                  className={cn(
                    "flex flex-col gap-1.5 rounded-[14px] bg-background p-3.5 border transition-colors hover:border-primary/40",
                    hasItems ? "border-brand-yellow" : "border-border/60",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-warning-bg text-warning-fg">
                      <q.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="text-[26px] leading-[30px] font-extrabold tracking-tight text-admin-ink tabular-nums">
                      {q.loading ? "—" : q.count}
                    </span>
                  </div>
                  <strong className="text-sm font-bold text-admin-ink">
                    {q.label}
                  </strong>
                  <span
                    className={cn(
                      "text-xs font-medium",
                      hasItems ? "text-warning-fg" : "text-muted-foreground",
                    )}
                  >
                    {q.meta}
                  </span>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Totals Stat Strip */}
      <section
        aria-label="Totals"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
      >
        <div className="rounded-[var(--a-radius)] border border-border bg-card p-4 flex flex-col gap-1.5 min-w-0">
          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-admin-subtle">
            <Banknote className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Revenue
          </span>
          {statsLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground my-1" />
          ) : revenueEntries.length > 0 ? (
            <div className="flex flex-col gap-0.5">
              {revenueEntries.map(([curr, amt], idx) => (
                <span
                  key={curr}
                  className={cn(
                    "font-extrabold tracking-[-0.02em] text-admin-ink tabular-nums",
                    idx === 0
                      ? "text-2xl leading-[30px]"
                      : "text-lg leading-6 text-admin-strong",
                  )}
                >
                  {formatCurrencyAmount(curr, amt)}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-2xl leading-[30px] font-extrabold text-admin-ink">
              —
            </span>
          )}
          <span className="text-xs text-muted-foreground">
            Shown per currency, never summed
          </span>
        </div>

        <div className="rounded-[var(--a-radius)] border border-border bg-card p-4 flex flex-col gap-1.5 min-w-0">
          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-admin-subtle">
            <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Total users
          </span>
          <span className="text-2xl leading-[30px] font-extrabold tracking-[-0.02em] text-admin-ink tabular-nums">
            {statsLoading
              ? "—"
              : (stats?.totalUsers?.toLocaleString("pl-PL") ?? "—")}
          </span>
          <span className="text-xs text-muted-foreground">
            Registered customers
          </span>
        </div>

        <div className="rounded-[var(--a-radius)] border border-border bg-card p-4 flex flex-col gap-1.5 min-w-0">
          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-admin-subtle">
            <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Total shipments
          </span>
          <span className="text-2xl leading-[30px] font-extrabold tracking-[-0.02em] text-admin-ink tabular-nums">
            {statsLoading
              ? "—"
              : (stats?.totalShipments?.toLocaleString("pl-PL") ?? "—")}
          </span>
          <span className="text-xs text-muted-foreground">All time</span>
        </div>

        <div className="rounded-[var(--a-radius)] border border-border bg-card p-4 flex flex-col gap-1.5 min-w-0">
          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-admin-subtle">
            <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Marketing leads
          </span>
          <span className="text-2xl leading-[30px] font-extrabold tracking-[-0.02em] text-admin-ink tabular-nums">
            {statsLoading
              ? "—"
              : (stats?.leads?.toLocaleString("pl-PL") ?? "—")}
          </span>
          <span className="text-xs text-muted-foreground">
            Active shipping estimates
          </span>
        </div>

        <div className="rounded-[var(--a-radius)] border border-border bg-card p-4 flex flex-col gap-1.5 min-w-0">
          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-admin-subtle">
            <Truck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Active shipments
          </span>
          <span className="text-2xl leading-[30px] font-extrabold tracking-[-0.02em] text-admin-ink tabular-nums">
            {statsLoading
              ? "—"
              : (stats?.activeShipments?.toLocaleString("pl-PL") ?? "—")}
          </span>
          <span className="text-xs text-muted-foreground">
            Paid, not yet delivered
          </span>
        </div>
      </section>

      {/* Main Content Split: Recent Shipments (2fr) + Leads & Signups (1fr) */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-5 items-start">
        {/* Recent Shipments Table */}
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-admin-ink">
              <Package className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
              Recent shipments
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/shipments">
                View all
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardHeader>

          {!canReadShipments ? (
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Requires <span className="font-mono">shipment:read</span> permission.
            </CardContent>
          ) : shipmentsLoading ? (
            <CardContent className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </CardContent>
          ) : !recentShipmentsData?.data.length ? (
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No recent shipments
            </CardContent>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tracking #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Route</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead numeric>Paid</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentShipmentsData.data.map((shipment) => (
                  <TableRow key={shipment.id}>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/dashboard/shipments?shipment=${encodeURIComponent(shipment.id)}`}
                          className="font-mono text-[13px] font-semibold text-admin-ink hover:text-primary transition-colors"
                        >
                          {shipment.customTrackingNumber}
                        </Link>
                        <CopyButton
                          text={shipment.customTrackingNumber}
                          className="h-6 w-6"
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-admin-ink truncate max-w-[180px]">
                          {shipment.user.name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate max-w-[180px]">
                          {shipment.user.email}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-admin-strong">
                      {shipment.pickupAddress.countryCode} &rarr;{" "}
                      {shipment.dropoffAddress.countryCode}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={shipment.shipmentStatus} small />
                    </TableCell>
                    <TableCell numeric className="font-semibold text-admin-ink">
                      {formatCurrencyAmount(
                        shipment.currency,
                        shipment.actualPrice,
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        {/* Right Stack: Marketing Leads + Recent Signups */}
        <div className="flex flex-col gap-5 min-w-0">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-admin-ink">
                <Mail className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
                Marketing leads
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/dashboard/leads">
                  View all
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {!canReadLeads ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Requires <span className="font-mono">leads:read</span> permission.
                </p>
              ) : leadsLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : !recentLeadsData?.data.length ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No recent leads
                </p>
              ) : (
                <ul className="divide-y divide-admin-line-soft py-1">
                  {recentLeadsData.data.map((lead) => (
                    <li
                      key={lead.id}
                      className="flex items-center justify-between gap-3 px-[18px] py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-admin-ink truncate">
                          {lead.user
                            ? lead.user.name
                            : lead.email ||
                              (lead.guestId
                                ? `Guest · ${lead.guestId.slice(0, 8)}`
                                : "Guest User")}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {lead.pickupLocation.city},{" "}
                          {lead.pickupLocation.countryCode} &rarr;{" "}
                          {lead.dropoffLocation.city},{" "}
                          {lead.dropoffLocation.countryCode}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <Badge
                          variant={lead.converted ? "success" : "warning"}
                        >
                          {lead.converted ? "Converted" : "New"}
                        </Badge>
                        <span className="text-[11px] text-muted-foreground">
                          {formatDateTime(lead.createdAt)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-admin-ink">
                <UserPlus
                  className="h-[18px] w-[18px] text-primary"
                  aria-hidden="true"
                />
                Recent signups
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/dashboard/users">
                  View all
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {!canReadUsers ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Requires <span className="font-mono">user:read</span> permission.
                </p>
              ) : usersLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : !recentUsersData?.users.length ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No recent signups
                </p>
              ) : (
                <ul className="divide-y divide-admin-line-soft py-1">
                  {recentUsersData.users.map((user) => (
                    <li
                      key={user.id}
                      className="flex items-center justify-between gap-3 px-[18px] py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-admin-ink truncate">
                          {user.name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {user.email}
                        </p>
                      </div>
                      <Badge variant={user.is_verified ? "neutral" : "warning"}>
                        {user.is_verified ? "Verified" : "Unverified"}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
