"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useResolveVatReview,
  useVatAlertSettings,
  useVatReviews,
} from "@/hooks/admin/use-vat";
import { Can } from "@/components/auth/can";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date";
import {
  CLIENT_TYPE_LABEL,
  REVIEW_REASON_LABEL,
  type VatReview,
  type VatReviewFilter,
} from "@/types/vat";
import {
  Bell,
  Check,
  Eye,
  Loader2,
  Lock,
  Scale,
  Settings,
  ShieldCheck,
} from "lucide-react";

/**
 * Orders that need a person: accepted at 0% VAT pending accountant review, or
 * held because the Biała lista / VIES registry could not be reached. Resolving
 * records who looked and why; it never changes the customer's price.
 */
export default function VatReviewsPage() {
  const [filter, setFilter] = useState<VatReviewFilter>("OPEN");
  const { data, isLoading } = useVatReviews(filter);
  const { data: alerts } = useVatAlertSettings();
  const reviews = data?.reviews ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const { mutate: resolve, isPending } = useResolveVatReview();

  const selected: VatReview | null =
    reviews.find((r) => r.id === selectedId) ?? reviews[0] ?? null;

  const handleSelect = (review: VatReview) => {
    setSelectedId(review.id);
    setNote("");
  };

  const handleResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !note.trim()) return;
    resolve(
      {
        id: selected.id,
        note: note.trim(),
        ...(selected.reviewReason === "RC_VIES_INVALID"
          ? { action: "APPROVE_RC_OVERRIDE" as const }
          : {}),
      },
      {
        onSuccess: () => {
          setNote("");
          setSelectedId(null);
        },
      },
    );
  };

  const reasonBadgeVariant = (review: VatReview) => {
    if (review.reviewStatus === "RESOLVED") return "success" as const;
    if (
      review.reviewReason === "VALIDATION_UNAVAILABLE" ||
      review.reviewReason === "RC_VIES_INVALID"
    ) {
      return "danger" as const;
    }
    return "warning" as const;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[13px] font-medium text-muted-foreground">
            Finance
          </span>
          <h1 className="mt-0.5 flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-tight text-admin-ink">
            <Scale className="size-6 text-primary" />
            VAT review
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Orders accepted at 0% awaiting the accountant, and orders held because the tax registry couldn&apos;t be reached. The customer&apos;s price never changes.
          </p>
        </div>
        <Tabs
          value={filter}
          onValueChange={(v) => {
            setFilter(v as VatReviewFilter);
            setSelectedId(null);
            setNote("");
          }}
        >
          <TabsList>
            <TabsTrigger value="OPEN">Open</TabsTrigger>
            <TabsTrigger value="RESOLVED">Resolved</TabsTrigger>
            <TabsTrigger value="ALL">All</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <Card className="flex-[3] min-w-[340px] overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Why</TableHead>
                <TableHead>Client type</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>VAT</TableHead>
                <TableHead numeric>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-56 text-center">
                    <Loader2 className="mx-auto size-7 animate-spin text-primary" />
                  </TableCell>
                </TableRow>
              ) : reviews.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-56 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <ShieldCheck className="size-9 opacity-25" />
                      <p className="text-sm font-semibold text-admin-ink">
                        Nothing to review.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                reviews.map((review) => {
                  const isSelected = selected?.id === review.id;
                  return (
                    <TableRow
                      key={review.id}
                      data-state={isSelected ? "selected" : undefined}
                      className="cursor-pointer"
                      onClick={() => handleSelect(review)}
                    >
                      <TableCell>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelect(review);
                          }}
                          className="font-mono text-[13px] font-bold text-primary hover:underline"
                        >
                          {review.shipment.customTrackingNumber ??
                            review.shipmentId.slice(0, 8)}
                        </button>
                        <span className="block text-xs text-muted-foreground">
                          {formatDateTime(review.createdAt)}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-[240px] whitespace-normal">
                        <Badge variant={reasonBadgeVariant(review)}>
                          {review.reviewReason
                            ? REVIEW_REASON_LABEL[review.reviewReason]
                            : review.reviewStatus === "RESOLVED"
                              ? "Resolved"
                              : "Review"}
                        </Badge>
                        {review.validationStatus !== "NOT_REQUIRED" && (
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {review.validationProvider} {review.validationStatus}
                            {review.validationRef ? ` · ${review.validationRef}` : ""}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-admin-ink">
                        {CLIENT_TYPE_LABEL[review.clientType]}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-admin-strong">
                        {review.routeType}
                      </TableCell>
                      <TableCell>
                        <Badge variant="neutral">{review.vatCode}</Badge>
                      </TableCell>
                      <TableCell numeric className="font-bold text-admin-ink">
                        {formatCurrency(review.currency, review.totalGross)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </Card>

        {selected && (
          <Card className="flex-[2] min-w-[320px]">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle>
                <Scale className="size-4 text-primary" />
                <span>
                  {selected.reviewStatus === "OPEN" ? "Resolve " : "Review "}
                  <Link
                    href={`/dashboard/shipments?shipment=${selected.shipmentId}`}
                    className="font-mono text-primary hover:underline"
                  >
                    {selected.shipment.customTrackingNumber ??
                      selected.shipmentId.slice(0, 8)}
                  </Link>
                </span>
              </CardTitle>
              <Badge
                variant={
                  selected.reviewStatus === "OPEN" ? "warning" : "success"
                }
              >
                {selected.reviewStatus === "OPEN" ? "Open" : "Resolved"}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">VAT code</dt>
                <dd className="font-semibold text-admin-ink">
                  {selected.vatCode} ({selected.vatRatePercent}%)
                </dd>
                <dt className="text-muted-foreground">Client</dt>
                <dd className="font-semibold text-admin-ink">
                  {CLIENT_TYPE_LABEL[selected.clientType]}
                </dd>
                <dt className="text-muted-foreground">Route</dt>
                <dd className="font-mono font-semibold text-admin-ink">
                  {selected.routeType}
                </dd>
                <dt className="text-muted-foreground">Total</dt>
                <dd className="font-bold tabular-nums text-admin-ink">
                  {formatCurrency(selected.currency, selected.totalGross)}
                </dd>
              </dl>

              {selected.reviewStatus === "OPEN" ? (
                <form className="space-y-4" onSubmit={handleResolve}>
                  {selected.reviewReason === "RC_VIES_INVALID" && (
                    <div className="mls-note mls-note-warn">
                      <span>
                        VIES reported this customer&apos;s EU VAT number as inactive,
                        so Reverse Charge (RC) was blocked. You can re-check VIES,
                        convert this order to B2C, or override with a documented reason.
                      </span>
                    </div>
                  )}

                  {selected.reviewReason === "VALIDATION_UNAVAILABLE" && (
                    <div className="mls-note mls-note-warn">
                      <span>
                        The tax ID could not be checked. Resolving releases the
                        held invoice as it stands — confirm the customer&apos;s
                        tax ID by another route first.
                      </span>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label
                        htmlFor="vat-resolve-note"
                        className="text-[13px] font-semibold text-admin-strong"
                      >
                        Note (required)
                      </Label>
                      <Badge variant="neutral">
                        <Lock className="size-3" />
                        Internal only
                      </Badge>
                    </div>
                    <Textarea
                      id="vat-resolve-note"
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Accountant's reasoning, kept on record (e.g. confirmed 0% VAT for this lane)"
                    />
                  </div>

                  <div className="mls-note mls-note-ok">
                    <Eye aria-hidden="true" />
                    <span>
                      The customer is not notified and their price doesn&apos;t
                      change.
                    </span>
                  </div>

                  <div className="flex flex-wrap justify-end gap-2">
                    {selected.reviewReason === "RC_VIES_INVALID" && (
                      <>
                        <Can do="staff:write" fallback="disable">
                          <Button
                            type="button"
                            variant="outline"
                            disabled={isPending}
                            onClick={() =>
                              resolve(
                                {
                                  id: selected.id,
                                  note: note.trim() || "Re-checked VIES from admin review queue",
                                  action: "RECHECK_VIES",
                                },
                                { onSuccess: () => setNote("") },
                              )
                            }
                          >
                            Re-check VIES
                          </Button>
                        </Can>
                        <Can do="staff:write" fallback="disable">
                          <Button
                            type="button"
                            variant="outline"
                            disabled={!note.trim() || isPending}
                            onClick={() =>
                              resolve(
                                {
                                  id: selected.id,
                                  note: note.trim(),
                                  action: "CONVERT_TO_B2C",
                                },
                                { onSuccess: () => setNote("") },
                              )
                            }
                          >
                            Convert to B2C
                          </Button>
                        </Can>
                      </>
                    )}
                    <Can do="staff:write" fallback="disable">
                      <Button
                        type="submit"
                        disabled={!note.trim() || isPending}
                      >
                        {isPending ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Check className="size-4" />
                        )}
                        {selected.reviewReason === "RC_VIES_INVALID"
                          ? "Override & release RC"
                          : "Resolve"}
                      </Button>
                    </Can>
                  </div>
                </form>
              ) : (
                <div className="space-y-2 border-t border-admin-line-soft pt-3 text-sm">
                  <span className="block text-xs font-semibold text-muted-foreground">
                    Resolution note
                  </span>
                  <p className="text-admin-ink">
                    {selected.reviewNote || "No note recorded."}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3.5">
          <div className="flex items-center gap-2.5 text-sm text-admin-strong">
            <Bell className="size-4 shrink-0 text-primary" />
            <span>
              {alerts?.emails && alerts.emails.length > 0 ? (
                <>
                  VAT review alerts go to{" "}
                  {alerts.emails.map((email, idx) => (
                    <span key={email}>
                      {idx > 0 && ", "}
                      <strong className="font-semibold text-admin-ink">
                        {email}
                      </strong>
                    </span>
                  ))}
                </>
              ) : (
                "No VAT alert recipients configured yet."
              )}
            </span>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/settings">
              <Settings className="size-3.5" />
              Change recipients
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
