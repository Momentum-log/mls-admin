"use client";

import { useState } from "react";
import { useInvoice, useMarkInvoicePaid } from "@/hooks/admin/use-invoices";
import { useShipmentTax } from "@/hooks/admin/use-vat";
import { useRequestInvoiceRefund } from "@/hooks/admin/use-refunds";
import { formatCurrency } from "@/utils/format-currency";
import { formatDate, formatDateTime } from "@/utils/format-date";
import { Can } from "@/components/auth/can";
import { ReasonDialog } from "@/components/admin/reason-dialog";
import { MarkPaidDialog } from "./mark-paid-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import CopyButton from "@/components/ui/copy-button";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Banknote,
  CreditCard,
  ExternalLink,
  History,
  Loader2,
  Undo2,
} from "lucide-react";

interface InvoiceDetailSheetProps {
  invoiceId: string | null;
  onOpenChange: (open: boolean) => void;
}

function KvRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 items-center justify-end gap-1.5 text-right text-sm font-semibold text-admin-ink tabular-nums">
        {children}
      </dd>
    </>
  );
}

/**
 * One invoice: amounts, customer, payments and its audit trail, with the two
 * staff actions the server offers on an invoice — mark a pending one paid
 * (a bank transfer, say) and open a refund request on a paid one.
 */
export function InvoiceDetailSheet({
  invoiceId,
  onOpenChange,
}: InvoiceDetailSheetProps) {
  const { data: invoice, isLoading } = useInvoice(invoiceId);
  const { mutate: markPaid, isPending: isMarkingPaid } = useMarkInvoicePaid();
  const { mutate: requestRefund, isPending: isRequesting } =
    useRequestInvoiceRefund();
  const { data: tax } = useShipmentTax(invoice?.shipmentId ?? null);
  const [markPaidOpen, setMarkPaidOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);

  const money = (amount: number | null | undefined) =>
    amount == null ? "—" : formatCurrency(invoice?.currency ?? "PLN", amount);

  return (
    <Sheet open={!!invoiceId} onOpenChange={onOpenChange}>
      <SheetContent side="right">
        <SheetHeader>
          <span className="mls-eyebrow">Invoice</span>
          <div className="flex flex-wrap items-center gap-2.5">
            <SheetTitle className="font-mono text-xl">
              {invoice?.invoiceNumber ?? "Loading…"}
            </SheetTitle>
            {invoice && (
              <>
                <StatusBadge kind="invoice" status={invoice.status} small />
                <Badge variant="outline">{invoice.selectedPaymentPlatform}</Badge>
              </>
            )}
          </div>
          <SheetDescription className="sr-only">
            Invoice details, payment history, and staff actions
          </SheetDescription>
        </SheetHeader>

        {isLoading || !invoice ? (
          <SheetBody className="items-center justify-center py-16">
            <Loader2 className="size-6 animate-spin text-primary" />
          </SheetBody>
        ) : (
          <>
            <SheetBody>
              <Card>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 text-[13px] leading-[18px] sm:grid-cols-2">
                    <div>
                      <span className="block text-xs font-semibold text-admin-strong">
                        Customer / Buyer
                      </span>
                      <span className="mt-0.5 block font-semibold text-admin-ink">
                        {invoice.user?.name ?? invoice.buyerName ?? "—"}
                      </span>
                      {invoice.user?.email && (
                        <span className="block text-muted-foreground">
                          {invoice.user.email}
                        </span>
                      )}
                      {invoice.buyerNip && (
                        <span className="block font-mono text-xs text-muted-foreground">
                          NIP {invoice.buyerNip}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="block text-xs font-semibold text-admin-strong">
                        Timeline
                      </span>
                      <span className="mt-0.5 block text-muted-foreground">
                        Issued {formatDateTime(invoice.invoiceDate ?? invoice.createdAt)}
                      </span>
                      {invoice.expiresAt && invoice.status === "PENDING" && (
                        <span className="block text-muted-foreground">
                          Expires {formatDateTime(invoice.expiresAt)}
                        </span>
                      )}
                      {invoice.paidAt && (
                        <span className="block text-success-fg">
                          Paid {formatDateTime(invoice.paidAt)}
                        </span>
                      )}
                      {invoice.refundedAt && (
                        <span className="block text-muted-foreground">
                          Refunded {formatDateTime(invoice.refundedAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-admin-line-soft pt-4">
                    {invoice.shipmentId && (
                      <KvRow label="Shipment">
                        <span className="font-mono text-xs">
                          {invoice.shipmentId.slice(0, 8)}…
                        </span>
                        <CopyButton
                          text={invoice.shipmentId}
                          tooltipText="Copy shipment id"
                        />
                      </KvRow>
                    )}
                    <KvRow label="Net">{money(invoice.totalNet)}</KvRow>
                    {invoice.discountCode && (invoice.discountAmount ?? 0) > 0 && (
                      <>
                        {invoice.originalTotal != null && (
                          <KvRow label="Original price">
                            <span className="line-through text-admin-ink-3">
                              {money(invoice.originalTotal)}
                            </span>
                          </KvRow>
                        )}
                        <KvRow label="Discount">
                          <Badge variant="success">{invoice.discountCode}</Badge>
                          <span className="font-semibold text-admin-success">
                            -{money(invoice.discountAmount ?? 0)}
                          </span>
                        </KvRow>
                      </>
                    )}
                    <KvRow
                      label={
                        tax?.snapshot?.vatCode === "RC"
                          ? "VAT (np.)"
                          : tax?.snapshot?.vatCode === "OSS" && tax.snapshot.departureCountry
                            ? `VAT ${tax.snapshot.departureCountry} ${tax.snapshot.vatRatePercent}% (OSS)`
                            : `VAT${invoice.taxRule ? ` (${invoice.taxRule.vatRate}%)` : tax?.snapshot ? ` (${tax.snapshot.vatRatePercent}%)` : ""}`
                      }
                    >
                      {tax?.snapshot && (
                        <Badge variant="info">
                          {tax.snapshot.vatCode === "RC" ? "np. (RC)" : tax.snapshot.vatCode}
                        </Badge>
                      )}
                      <span>
                        {tax?.snapshot?.vatCode === "RC"
                          ? "np."
                          : money(invoice.totalVat ?? invoice.taxAmount)}
                      </span>
                    </KvRow>
                    {tax?.snapshot && (tax.snapshot.notePl || tax.snapshot.noteEn) && (
                      <KvRow label="VAT note">
                        <span className="font-medium text-admin-strong">
                          {tax.snapshot.vatCode === "RC"
                            ? `${tax.snapshot.notePl || "Odwrotne obciążenie"} / ${tax.snapshot.noteEn || "Reverse charge"}`
                            : tax.snapshot.notePl || tax.snapshot.noteEn}
                        </span>
                      </KvRow>
                    )}
                    {tax?.snapshot?.vatCode === "RC" && (
                      <KvRow label="Seller EU VAT">
                        <span className="font-mono text-xs font-semibold text-admin-ink">
                          {(() => {
                            const raw = (invoice.sellerNip || "PL7272893300")
                              .replace(/[\s-]+/g, "")
                              .toUpperCase();
                            return raw.startsWith("PL") ? raw : `PL${raw}`;
                          })()}
                        </span>
                      </KvRow>
                    )}
                    {tax?.snapshot &&
                      (tax.snapshot.validationProvider === "VIES" || tax.snapshot.validationRef) && (
                        <KvRow label="VIES proof">
                          <div className="space-y-0.5 text-right text-xs">
                            <Badge
                              variant={
                                tax.snapshot.validationStatus === "VALID"
                                  ? "success"
                                  : tax.snapshot.validationStatus === "INVALID"
                                    ? "danger"
                                    : "warning"
                              }
                            >
                              {tax.snapshot.validationProvider ?? "VIES"} · {tax.snapshot.validationStatus}
                            </Badge>
                            {tax.snapshot.validationRef && (
                              <span className="block font-mono text-[11px] text-admin-strong">
                                Ref: {tax.snapshot.validationRef}
                              </span>
                            )}
                            {tax.snapshot.validatedAt && (
                              <span className="block text-[11px] text-muted-foreground">
                                {formatDateTime(tax.snapshot.validatedAt)}
                              </span>
                            )}
                          </div>
                        </KvRow>
                      )}
                    {invoice.currency !== "PLN" &&
                      invoice.exchangeRateValue != null && (
                        <>
                          <KvRow label="NBP rate">
                            {invoice.exchangeRateValue.toFixed(4)}
                            {invoice.exchangeRateDate
                              ? ` · ${formatDate(invoice.exchangeRateDate)}`
                              : ""}
                          </KvRow>
                          <KvRow label="VAT in PLN">
                            {formatCurrency("PLN", invoice.vatAmountPln ?? 0)}
                          </KvRow>
                        </>
                      )}
                    <KvRow label="Total">
                      <span className="text-lg font-bold text-admin-ink">
                        {money(invoice.totalGross ?? invoice.totalAmount)}
                      </span>
                    </KvRow>
                  </dl>
                </CardContent>
              </Card>

              {invoice.payments.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>
                      <CreditCard className="size-4 text-primary" />
                      Payments
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {invoice.payments.map((payment) => (
                      <div
                        key={payment.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-sm"
                      >
                        <div>
                          <span className="font-semibold text-admin-ink">
                            {payment.isManual ? "Manual" : payment.paymentGateway}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {formatDateTime(payment.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold tabular-nums text-admin-ink">
                            {formatCurrency(payment.currency, payment.amount)}
                          </span>
                          <StatusBadge
                            kind="payment"
                            status={payment.status}
                            small
                            variant="soft"
                          />
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>
                    <History className="size-4 text-primary" />
                    History
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {invoice.auditLogs.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No changes recorded.
                    </p>
                  ) : (
                    <ol className="space-y-3">
                      {invoice.auditLogs.map((entry) => (
                        <li
                          key={entry.id}
                          className="border-l-2 border-admin-line pl-3 text-sm"
                        >
                          <span className="font-semibold text-admin-ink">
                            {entry.action.replaceAll("_", " ")}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {formatDateTime(entry.timestamp)}
                            {entry.admin ? ` · ${entry.admin.name}` : ""}
                            {entry.reason ? ` · ${entry.reason}` : ""}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </CardContent>
              </Card>
            </SheetBody>

            <SheetFooter>
              {invoice.status === "PAID" && (
                <Can do="shipment:write" fallback="disable">
                  <Button
                    variant="destructive-outline"
                    onClick={() => setRefundOpen(true)}
                  >
                    <Undo2 className="size-4" />
                    Request a refund
                  </Button>
                </Can>
              )}
              <div className="flex-1" />
              {invoice.paymentLink && invoice.status === "PENDING" && (
                <Button variant="outline" asChild>
                  <a
                    href={invoice.paymentLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="size-4" />
                    Payment link
                  </a>
                </Button>
              )}
              {invoice.status === "PENDING" && (
                <Can do="shipment:write" fallback="disable">
                  <Button onClick={() => setMarkPaidOpen(true)}>
                    <Banknote className="size-4" />
                    Mark as paid
                  </Button>
                </Can>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>

      <MarkPaidDialog
        open={markPaidOpen}
        onOpenChange={setMarkPaidOpen}
        isLoading={isMarkingPaid}
        onConfirm={(payload) => {
          if (!invoiceId) return;
          markPaid(
            { id: invoiceId, ...payload },
            { onSuccess: () => setMarkPaidOpen(false) },
          );
        }}
      />

      <ReasonDialog
        open={refundOpen}
        onOpenChange={setRefundOpen}
        title="Request a refund?"
        description="This opens a refund request for the full amount. Nothing is sent until it is approved in Refunds."
        label="Reason"
        required
        visibility="internal"
        visibilityNote="Internal only. Opens a pending request in Finance → Refunds."
        confirmLabel="Open refund request"
        isLoading={isRequesting}
        onConfirm={(reason) => {
          if (!invoiceId) return;
          requestRefund(
            { invoiceId, reason },
            { onSuccess: () => setRefundOpen(false) },
          );
        }}
      />
    </Sheet>
  );
}
