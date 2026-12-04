"use client";

import { useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import { useInvoices } from "@/hooks/admin/use-invoices";
import { exportInvoicesCsv } from "@/lib/api/admin/invoices";
import { getApiErrorMessage } from "@/lib/api-error";
import type { InvoiceStatus } from "@/types/invoice";
import { formatCurrency } from "@/utils/format-currency";
import { formatDate } from "@/utils/format-date";
import { Pager } from "@/components/admin/pager";
import { InvoiceDetailSheet } from "@/components/invoices/invoice-detail-sheet";
import { ViuDoExportButton } from "@/components/vat/viu-do-export-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  Download,
  FileText,
  Loader2,
  ReceiptText,
} from "lucide-react";

const STATUS_TABS: { value: InvoiceStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PAID", label: "Paid" },
  { value: "PENDING", label: "Pending" },
  { value: "EXPIRED", label: "Expired" },
  { value: "REFUNDED", label: "Refunded" },
];

/**
 * Every invoice, with filters, a CSV export for accounting, and a detail
 * sheet for marking one paid or opening a refund.
 */
export default function InvoicesPage() {
  const [status, setStatus] = useState<InvoiceStatus | "ALL">("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const limit = 25;

  const filters = {
    status: status === "ALL" ? undefined : status,
    startDate: startDate || undefined,
    // The end date is inclusive of the whole day.
    endDate: endDate ? `${endDate}T23:59:59.999Z` : undefined,
  };
  const { data, isLoading, isFetching } = useInvoices({ ...filters, page, limit });
  const invoices = useMemo(() => data?.data ?? [], [data?.data]);

  const currencyTotals = useMemo(() => {
    const totals = new Map<string, number>();
    for (const inv of invoices) {
      const curr = inv.currency ?? "PLN";
      totals.set(curr, (totals.get(curr) ?? 0) + (inv.totalAmount ?? 0));
    }
    return Array.from(totals.entries());
  }, [invoices]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const blob = await exportInvoicesCsv(filters);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `invoices-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not export invoices"));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[13px] font-medium text-muted-foreground">
            Finance
          </span>
          <h1 className="mt-0.5 flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-tight text-admin-ink">
            <ReceiptText className="size-6 text-primary" />
            Invoices
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every invoice issued to customers. Click an invoice to inspect, mark paid, or open a refund.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ViuDoExportButton size="default" />
          <Button variant="outline" onClick={handleExport} disabled={isExporting}>
            {isExporting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            Export CSV
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={status}
          onValueChange={(value) => {
            setStatus(value as InvoiceStatus | "ALL");
            setPage(1);
          }}
        >
          <TabsList>
            {STATUS_TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[13px] font-semibold text-admin-strong">
            <Calendar className="size-4 text-muted-foreground" />
            <span>From</span>
            <Input
              id="from"
              type="date"
              className="w-[155px]"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label className="flex items-center gap-2 text-[13px] font-semibold text-admin-strong">
            <span>To</span>
            <Input
              id="to"
              type="date"
              className="w-[155px]"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
            />
          </label>
        </div>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead numeric>Total</TableHead>
              <TableHead>Issued</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-56 text-center">
                  <Loader2 className="mx-auto size-7 animate-spin text-primary" />
                </TableCell>
              </TableRow>
            ) : invoices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-56 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <FileText className="size-9 opacity-25" />
                    <p className="text-sm font-semibold text-admin-ink">No invoices match.</p>
                    <p className="text-xs">Try adjusting the status tab or date range.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              invoices.map((invoice) => (
                <TableRow
                  key={invoice.id}
                  data-state={selectedId === invoice.id ? "selected" : undefined}
                  className="cursor-pointer"
                  onClick={() => setSelectedId(invoice.id)}
                >
                  <TableCell>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(invoice.id);
                      }}
                      className="font-mono text-[13px] font-bold text-primary hover:underline"
                    >
                      {invoice.invoiceNumber}
                    </button>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium text-admin-ink">
                      {invoice.user?.name ?? "—"}
                    </span>
                    {invoice.user?.email && (
                      <span className="block text-xs text-muted-foreground">
                        {invoice.user.email}
                      </span>
                    )}
                  </TableCell>
                  <TableCell numeric className="font-bold text-admin-ink">
                    {formatCurrency(invoice.currency ?? "PLN", invoice.totalAmount)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(invoice.invoiceDate ?? invoice.createdAt)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge kind="invoice" status={invoice.status} small />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {currencyTotals.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-admin-line-soft bg-background px-4 py-2 text-xs text-muted-foreground">
            <span>
              Page totals (never summed across currencies):{" "}
              {currencyTotals.map(([curr, amt], idx) => (
                <span key={curr}>
                  {idx > 0 && " · "}
                  <strong className="font-bold text-admin-ink tabular-nums">
                    {formatCurrency(curr, amt)}
                  </strong>
                </span>
              ))}
            </span>
          </div>
        )}

        <Pager
          page={page}
          pagination={data?.pagination}
          onPageChange={setPage}
          isLoading={isFetching}
        />
      </Card>

      <InvoiceDetailSheet
        invoiceId={selectedId}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
    </div>
  );
}
