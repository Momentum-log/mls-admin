"use client";

import { useState } from "react";
import {
  useInquiries,
  useUpdateInquiryStatus,
} from "@/hooks/admin/use-inquiries";
import { useDebounce } from "@/hooks/use-debounce";
import { useCan } from "@/components/auth/can";
import type { FreightType, InquiryStatus } from "@/types/inquiry";
import { formatDateTime } from "@/utils/format-date";
import { Pager } from "@/components/admin/pager";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Globe,
  Handshake,
  Loader2,
  Mail,
  Phone,
  Plane,
  Search,
  Truck,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<InquiryStatus, string> = {
  PENDING: "Pending",
  CONTACTED: "Contacted",
  RESOLVED: "Resolved",
};

const STATUS_TABS: { value: InquiryStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "RESOLVED", label: "Resolved" },
];

const FREIGHT_META: Record<
  FreightType,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  ROAD: { label: "Road", icon: Truck },
  SEA: { label: "Sea", icon: Globe },
  AIR: { label: "Air", icon: Plane },
};

/**
 * Partner enquiries from the public "work with us" form. Staff contact the
 * sender outside the dashboard and track where each one stands here.
 */
export default function InquiriesPage() {
  const [status, setStatus] = useState<InquiryStatus | "ALL">("PENDING");
  const [freight, setFreight] = useState<FreightType | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading, isFetching } = useInquiries({
    status: status === "ALL" ? undefined : status,
    freightType: freight === "ALL" ? undefined : freight,
    search: debouncedSearch,
    page,
    limit,
  });
  const inquiries = data?.data ?? [];

  const { mutate: updateStatus, isPending } = useUpdateInquiryStatus();
  const { can } = useCan();
  const canWrite = can("inquiries:write");

  const toggleFreight = (next: FreightType) => {
    setFreight((prev) => (prev === next ? "ALL" : next));
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="space-y-1">
        <span className="mls-eyebrow block">Growth</span>
        <h1 className="flex items-center gap-2.5 text-[26px] leading-[32px] font-bold tracking-[-0.02em] text-admin-ink">
          <Handshake className="size-6 text-primary" />
          Partner enquiries
        </h1>
        <p className="text-sm text-admin-subtle">
          Freight partnership requests from the website. A specialist promised a
          reply within 24 hours.
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-admin-muted" />
          <Input
            type="search"
            className="pl-9"
            placeholder="Name, company, email or phone"
            aria-label="Search enquiries"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {/* Status segmented tabs */}
        <div
          role="tablist"
          aria-label="Status"
          className="inline-flex h-10 items-center rounded-xl bg-muted p-1"
        >
          {STATUS_TABS.map((tab) => {
            const active = status === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatus(tab.value);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex h-8 items-center rounded-[10px] px-3 text-[13px] font-semibold transition-colors",
                  active
                    ? "bg-card text-primary shadow-xs"
                    : "text-admin-subtle hover:text-admin-ink",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Freight type chips */}
        <div
          role="group"
          aria-label="Freight type"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(Object.keys(FREIGHT_META) as FreightType[]).map((f) => {
            const { label, icon: Icon } = FREIGHT_META[f];
            const active = freight === f;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={active}
                onClick={() => toggleFreight(f)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold transition-colors",
                  active
                    ? "border-primary bg-admin-tint text-primary"
                    : "border-border bg-card text-admin-strong hover:bg-muted",
                )}
              >
                <Icon className="size-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Enquiries Table Card */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Contact</TableHead>
              <TableHead>Freight</TableHead>
              <TableHead>What they need</TableHead>
              <TableHead>Received</TableHead>
              <TableHead className="w-[155px]">Status</TableHead>
              <TableHead className="w-[140px] text-right">
                <span className="sr-only">Reply</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-44 text-center">
                  <Loader2 className="mx-auto size-6 animate-spin text-primary" />
                </TableCell>
              </TableRow>
            ) : inquiries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-44 text-center">
                  <div className="flex flex-col items-center gap-1.5 text-admin-muted">
                    <Handshake className="size-8 opacity-40" />
                    <p className="text-sm font-medium">No enquiries match.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              inquiries.map((inquiry) => (
                <TableRow key={inquiry.id} className="align-top">
                  <TableCell className="whitespace-normal">
                    <div className="font-bold text-sm text-admin-ink">
                      {inquiry.name}
                    </div>
                    <div className="text-xs text-admin-subtle">
                      {inquiry.companyName} · {inquiry.email}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {inquiry.freightTypes.map((f) => {
                        const meta = FREIGHT_META[f];
                        const Icon = meta?.icon;
                        return (
                          <Badge key={f} variant="info">
                            {Icon && <Icon className="size-3" />}
                            {meta?.label ?? f}
                          </Badge>
                        );
                      })}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[360px] whitespace-pre-wrap text-sm text-admin-strong">
                    {inquiry.description}
                  </TableCell>
                  <TableCell className="text-sm text-admin-subtle">
                    {formatDateTime(inquiry.createdAt)}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={inquiry.status}
                      disabled={!canWrite || isPending}
                      onValueChange={(value) =>
                        updateStatus({
                          id: inquiry.id,
                          status: value as InquiryStatus,
                        })
                      }
                    >
                      <SelectTrigger
                        className="h-[34px] w-[140px]"
                        aria-label={`Status for ${inquiry.companyName}`}
                        title={canWrite ? undefined : "Requires inquiries:write"}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(STATUS_LABEL) as InquiryStatus[]).map(
                          (s) => (
                            <SelectItem key={s} value={s}>
                              {STATUS_LABEL[s]}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button variant="outline" size="sm" asChild>
                        <a href={`mailto:${inquiry.email}`}>
                          <Mail className="size-3.5" />
                          Email
                        </a>
                      </Button>
                      {inquiry.phone && (
                        <Button variant="ghost" size="icon-sm" asChild>
                          <a
                            href={`tel:${inquiry.phone}`}
                            aria-label={`Call ${inquiry.name}`}
                            title={inquiry.phone}
                          >
                            <Phone className="size-4" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <Pager
          page={page}
          pagination={data?.pagination}
          onPageChange={setPage}
          isLoading={isFetching}
        />
      </Card>
    </div>
  );
}
