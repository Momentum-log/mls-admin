"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  useDhlSettings,
  useGlobalCommissionSettings,
  useInvoiceExpiration,
  useReminderSettings,
  useUpdateDhlSettings,
  useUpdateInvoiceExpiration,
  useUpdateReminderSettings,
} from "@/hooks/settings/use-settings";
import { useCan, Can } from "@/components/auth/can";
import GlobalCommissionSheet from "@/components/carriers/global-commission-sheet";
import type { DhlSettings, ReminderSettings } from "@/types/settings";
import { formatCurrency } from "@/utils/format-currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  BillingSection,
  FxSection,
  HiddenServicesSection,
  HideRulesSection,
  VatAlertsSection,
} from "@/components/vat/settings-sections";
import { CompanySettingsSection } from "@/components/settings/company-settings-section";
import { PaymentGatewaysSection } from "@/components/settings/payment-gateways-section";
import { cn } from "@/lib/utils";
import {
  Banknote,
  BellRing,
  Check,
  Clock,
  CreditCard,
  EyeOff,
  Landmark,
  Loader2,
  Lock,
  Mail,
  Repeat,
  Scale,
  Settings,
  ShieldAlert,
  Truck,
  Users,
} from "lucide-react";

type SettingsGroupId = "money" | "carriers" | "customers" | "vat";

const SETTINGS_GROUPS: Array<{
  id: SettingsGroupId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "money",
    label: "Money",
    description: "Commission safety net, invoice windows, reminders, and exchange rates.",
    icon: Banknote,
  },
  {
    id: "carriers",
    label: "Carriers",
    description: "DHL collection defaults, hidden services, and slow-option rules.",
    icon: Truck,
  },
  {
    id: "customers",
    label: "Customers",
    description: "Billing address and tax ID requirements before booking.",
    icon: Users,
  },
  {
    id: "vat",
    label: "VAT",
    description: "VAT review alerts and tax registry notifications.",
    icon: Scale,
  },
];

/** A settings card, or a lock notice when the admin cannot read it. */
function Section({
  icon: Icon,
  title,
  description,
  readPermission,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  readPermission: string;
  children: ReactNode;
}) {
  const { can } = useCan();
  const allowed = can(readPermission);

  return (
    <Card className={cn(!allowed && "opacity-80")}>
      <CardHeader>
        <CardTitle>
          {allowed ? (
            <Icon className="h-[18px] w-[18px] text-brand-blue" />
          ) : (
            <Lock className="h-[18px] w-[18px] text-admin-muted" />
          )}
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
        {!allowed && (
          <CardAction>
            <Badge variant="neutral">
              <Lock className="h-3 w-3" />
              Requires {readPermission}
            </Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {allowed ? (
          children
        ) : (
          <p className="text-xs text-muted-foreground">
            You do not have permission to view this section. Ask a Super
            Administrator for <span className="font-mono font-semibold text-admin-strong">{readPermission}</span>.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Loading() {
  return (
    <div className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin text-brand-blue" />
      <span>Loading…</span>
    </div>
  );
}

function GlobalCommissionSection() {
  const { data, isLoading } = useGlobalCommissionSettings();
  const [open, setOpen] = useState(false);

  if (isLoading) return <Loading />;

  const show = (value: number | null | undefined, currency: string) =>
    value == null ? "Not set" : formatCurrency(currency, value);

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-1 gap-3 rounded-xl border border-admin-line-soft bg-muted/40 p-3.5 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-medium text-muted-foreground">
            Price threshold (PLN)
          </dt>
          <dd className="mt-0.5 font-bold tabular-nums text-admin-ink">
            {show(data?.minRatePln, "PLN")}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted-foreground">
            Flat commission (PLN)
          </dt>
          <dd className="mt-0.5 font-bold tabular-nums text-admin-ink">
            {show(data?.minFlatPln, "PLN")}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted-foreground">
            Maximum commission (PLN)
          </dt>
          <dd className="mt-0.5 font-bold tabular-nums text-admin-ink">
            {data?.maxFlatPln == null ? "No cap" : formatCurrency("PLN", data.maxFlatPln)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted-foreground">
            EUR values
          </dt>
          <dd className="mt-0.5 font-semibold text-admin-ink">
            {data?.isEurManual ? "Set by hand" : "Converted from PLN"}
          </dd>
        </div>
        {data?.isEurManual && (
          <>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">
                Flat commission (EUR)
              </dt>
              <dd className="mt-0.5 font-bold tabular-nums text-admin-ink">
                {show(data?.minFlatEur, "EUR")}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">
                Maximum commission (EUR)
              </dt>
              <dd className="mt-0.5 font-bold tabular-nums text-admin-ink">
                {data?.maxFlatEur == null ? "Auto from PLN" : formatCurrency("EUR", data.maxFlatEur)}
              </dd>
            </div>
          </>
        )}
      </dl>
      <div className="flex flex-wrap items-center gap-3">
        <Can do="staff:write" fallback="disable">
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            Edit safety net
          </Button>
        </Can>
        <Link
          href="/dashboard/carriers"
          className="text-xs font-semibold text-brand-blue hover:text-brand-blue-hover hover:underline"
        >
          Per-carrier commissions
        </Link>
        <Link
          href="/dashboard/commissions"
          className="text-xs font-semibold text-brand-blue hover:text-brand-blue-hover hover:underline"
        >
          Commission mode and calculator
        </Link>
      </div>
      <GlobalCommissionSheet open={open} onOpenChange={setOpen} />
    </div>
  );
}

function DhlSection() {
  const { data, isLoading } = useDhlSettings();
  if (isLoading || !data) return <Loading />;
  // Keyed on the saved values so a refetch after saving resets the form.
  return <DhlForm key={JSON.stringify(data)} initial={data} />;
}

function DhlForm({ initial }: { initial: DhlSettings }) {
  const { mutate: save, isPending } = useUpdateDhlSettings();
  const [form, setForm] = useState({
    hubHandoffDefault: initial.hubHandoffDefault,
    firstMileFeePln: String(initial.firstMileFeePln),
  });

  const fee = Number(form.firstMileFeePln);
  const isValid = Number.isFinite(fee) && fee >= 0 && fee <= 10_000;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (isValid)
          save({
            firstMileFeePln: fee,
            hubHandoffDefault: form.hubHandoffDefault,
          });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="dhl-fee">Collection fee (PLN)</Label>
          <Input
            id="dhl-fee"
            type="number"
            min={0}
            max={10000}
            step="0.01"
            value={form.firstMileFeePln}
            onChange={(e) =>
              setForm({ ...form, firstMileFeePln: e.target.value })
            }
          />
          <p className="text-xs text-muted-foreground">
            Charged when MLS collects a DHL export parcel from the customer. New
            quotes use it; quotes already given keep their fee.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label>Hand parcels to DHL at the hub by</Label>
          <Select
            value={form.hubHandoffDefault}
            onValueChange={(value) =>
              setForm({
                ...form,
                hubHandoffDefault: value as DhlSettings["hubHandoffDefault"],
              })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="COURIER">Booking a DHL courier</SelectItem>
              <SelectItem value="SERVICE_POINT">
                Dropping at a service point
              </SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Pre-selected in the Collections queue; staff can still pick the
            other.
          </p>
        </div>
      </div>
      <div className="flex justify-end">
        <Can do="staff:write" fallback="disable">
          <Button type="submit" disabled={!isValid || isPending}>
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Save DHL settings
          </Button>
        </Can>
      </div>
    </form>
  );
}

function InvoiceWindowSection() {
  const { data: current, isLoading } = useInvoiceExpiration();
  if (isLoading) return <Loading />;
  return (
    <InvoiceWindowForm key={current ?? "unknown"} current={current ?? null} />
  );
}

function InvoiceWindowForm({ current }: { current: number | null }) {
  const { mutate: save, isPending } = useUpdateInvoiceExpiration();
  const [hours, setHours] = useState(current == null ? "" : String(current));

  const value = Number(hours);
  const isValid = Number.isInteger(value) && value >= 1 && value <= 168;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (isValid) save(value);
      }}
    >
      <div className="max-w-sm space-y-1.5">
        <Label htmlFor="invoice-hours">Hours a new invoice stays payable</Label>
        <Input
          id="invoice-hours"
          type="number"
          min={1}
          max={168}
          step={1}
          value={hours}
          placeholder={
            current == null ? "Current value not reported" : undefined
          }
          onChange={(e) => setHours(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          From 1 hour to 168 (one week). Invoices already issued keep their
          deadline.
          {current == null &&
            " This server version does not report the current value."}
        </p>
      </div>
      <div className="flex justify-end">
        <Can do="shipment:write" fallback="disable">
          <Button type="submit" disabled={!isValid || isPending}>
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Save payment window
          </Button>
        </Can>
      </div>
    </form>
  );
}

function ReminderSection() {
  const { data, isLoading } = useReminderSettings();
  if (isLoading) return <Loading />;
  return <ReminderForm key={JSON.stringify(data ?? null)} initial={data} />;
}

function ReminderForm({ initial }: { initial?: ReminderSettings }) {
  const { mutate: save, isPending } = useUpdateReminderSettings();
  const [enabled, setEnabled] = useState(initial?.isEnabled ?? false);
  const [hours, setHours] = useState(String(initial?.reminderHoursBefore ?? 3));

  const value = Number(hours);
  const isValid = Number.isInteger(value) && value >= 1 && value <= 24;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (isValid) save({ isEnabled: enabled, reminderHoursBefore: value });
      }}
    >
      <div className="flex items-center justify-between gap-4 rounded-xl border border-admin-line-soft bg-muted/40 px-3.5 py-3">
        <Label htmlFor="reminder-enabled" className="cursor-pointer">
          Email customers before an invoice expires
        </Label>
        <Switch
          id="reminder-enabled"
          checked={enabled}
          onCheckedChange={setEnabled}
        />
      </div>
      <div className="max-w-xs space-y-1.5">
        <Label htmlFor="reminder-hours">Hours before expiry</Label>
        <Input
          id="reminder-hours"
          type="number"
          min={1}
          max={24}
          step={1}
          value={hours}
          disabled={!enabled}
          onChange={(e) => setHours(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">From 1 to 24.</p>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={!isValid || isPending}>
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          Save reminders
        </Button>
      </div>
    </form>
  );
}

/**
 * System settings, grouped by job (Money, Carriers, Customers, VAT). Each card
 * checks the permission its own endpoints need, because they differ: commission
 * and DHL are staff settings, the invoice window is a shipment setting, and
 * payment reminders are an email setting.
 */
export default function SettingsPage() {
  const [activeGroup, setActiveGroup] = useState<SettingsGroupId>("money");
  const currentGroup =
    SETTINGS_GROUPS.find((g) => g.id === activeGroup) ?? SETTINGS_GROUPS[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="mls-eyebrow">Configuration</span>
          <h1 className="flex items-center gap-2.5 text-[28px] leading-[34px] font-black tracking-tight text-admin-ink">
            <Settings className="h-6 w-6 text-brand-blue" />
            Settings
          </h1>
          <p className="text-sm text-muted-foreground">
            Grouped by job. Each card checks its own permission; a locked card
            shows which one it needs.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <nav
          aria-label="Settings groups"
          className="flex shrink-0 flex-row gap-1 overflow-x-auto rounded-[var(--a-radius)] border border-border bg-card p-2 lg:sticky lg:top-20 lg:w-[220px] lg:flex-col"
        >
          {SETTINGS_GROUPS.map((group) => {
            const Icon = group.icon;
            const isActive = group.id === activeGroup;
            return (
              <button
                key={group.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => setActiveGroup(group.id)}
                className={cn(
                  "flex h-10 shrink-0 items-center gap-2.5 rounded-[10px] px-3 text-sm font-semibold transition-colors lg:w-full",
                  isActive
                    ? "bg-admin-tint text-brand-blue"
                    : "text-admin-strong hover:bg-muted/60 hover:text-admin-ink",
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{group.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 flex-1 space-y-4">
          <p className="text-xs font-medium text-muted-foreground">
            {currentGroup.description}
          </p>

          {activeGroup === "money" && (
            <>
              <Section
                icon={CreditCard}
                title="Payment gateways"
                description="Control which online payment providers are offered at checkout and whether automatic failover is active."
                readPermission="staff:read"
              >
                <PaymentGatewaysSection />
              </Section>

              <Section
                icon={ShieldAlert}
                title="Commission safety net"
                description="When a carrier's price is at or below the threshold, MLS adds the flat commission instead of its percentage. Carriers without their own thresholds use these."
                readPermission="staff:read"
              >
                <GlobalCommissionSection />
              </Section>

              <Section
                icon={Clock}
                title="Invoice payment window"
                description="How long customers have to pay before an invoice expires."
                readPermission="shipment:read"
              >
                <InvoiceWindowSection />
              </Section>

              <Section
                icon={BellRing}
                title="Payment reminders"
                description="A reminder email before an unpaid invoice expires."
                readPermission="email:write"
              >
                <ReminderSection />
              </Section>

              <Section
                icon={Repeat}
                title="Exchange rates"
                description="NBP Table A is the source. Invoices always use the NBP rate; the manual rate and buffer affect customer quotes only."
                readPermission="staff:read"
              >
                <FxSection />
              </Section>
            </>
          )}

          {activeGroup === "carriers" && (
            <>
              <Section
                icon={Truck}
                title="DHL eCommerce collections"
                description="The fee and handoff for parcels MLS collects and brings to the hub."
                readPermission="staff:read"
              >
                <DhlSection />
              </Section>

              <Section
                icon={EyeOff}
                title="Hidden carrier services"
                description="Services customers never see in quotes, for example FedEx International First."
                readPermission="staff:read"
              >
                <HiddenServicesSection />
              </Section>

              <Section
                icon={EyeOff}
                title="Hide slow options"
                description="Hide carrier options slower than a number of days, or whose name contains a keyword, from every price list."
                readPermission="staff:read"
              >
                <HideRulesSection />
              </Section>
            </>
          )}

          {activeGroup === "customers" && (
            <>
              <Section
                icon={Landmark}
                title="Company & invoice seller details"
                description="Full Momentum Logistics legal name, office address, and NIP printed on every customer invoice."
                readPermission="staff:read"
              >
                <CompanySettingsSection />
              </Section>

              <Section
                icon={Landmark}
                title="Billing requirements"
                description="Billing address and tax ID checks before a shipment can be booked."
                readPermission="staff:read"
              >
                <BillingSection />
              </Section>
            </>
          )}

          {activeGroup === "vat" && (
            <Section
              icon={Mail}
              title="VAT review alerts"
              description="Who is emailed when an order needs a VAT review or a tax ID registry is down. Empty means all staff."
              readPermission="staff:read"
            >
              <VatAlertsSection />
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
