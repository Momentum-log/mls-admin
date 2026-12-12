"use client";

import { useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useUsers } from "@/hooks/users/use-users";
import { useShippingQuote } from "@/hooks/shipping/use-shipping";
import {
  useCreateProxyShipment,
  useBypassPayment,
} from "@/hooks/shipments/use-shipments";
import { useDebounce } from "@/hooks/use-debounce";
import { User } from "@/types/user";
import type {
  ShippingRate,
  CarrierAddress,
} from "@/types/shipping-estimate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Loader2,
  ChevronLeft,
  ChevronRight,
  Search,
  Plus,
  Check,
  Eye,
  AlertTriangle,
  Banknote,
} from "lucide-react";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { Checkbox } from "@/components/ui/checkbox";
import {
  SHIPMENT_CATEGORIES,
  isShipmentCategory,
  shipmentCategoryLabel,
  type ShipmentCategoryKey,
} from "@/lib/shipment-categories";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/utils/format-currency";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  EMPTY_MANUAL_PAYMENT,
  ManualPaymentFields,
  isManualPaymentValid,
  toBypassPayload,
  type ManualPaymentValue,
} from "@/components/shipments/manual-payment-fields";

/** Steps in the shipment creation flow. */
const STEPS = [
  { id: 1, label: "Select user", title: "Who is this for?" },
  { id: 2, label: "Addresses", title: "Pickup and drop-off addresses" },
  { id: 3, label: "Package details", title: "Package weight and dimensions" },
  { id: 4, label: "Select rate", title: "Choose a rate" },
  { id: 5, label: "Confirm", title: "Confirm and create" },
] as const;

/** Default address state for the form inputs. */
const emptyAddress = {
  street1: "",
  street2: "",
  city: "",
  state: "",
  postalCode: "",
  countryCode: "",
  residential: false,
};

type AddressForm = typeof emptyAddress;

/**
 * Maps the wizard's flat form state onto the canonical address every
 * carrier-facing endpoint expects.
 */
function toCarrierAddress(form: AddressForm): CarrierAddress {
  return {
    streetLines: [form.street1, form.street2]
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 3),
    city: form.city.trim(),
    stateOrProvinceCode: form.state.trim() || undefined,
    postalCode: form.postalCode.trim(),
    countryCode: form.countryCode.trim().toUpperCase(),
    residential: form.residential,
  };
}

/**
 * Countries that do not use postal codes. Kept aligned with
 * mls-server/src/utils/postal-countries.ts, which the quote API enforces.
 */
const NON_POSTAL_COUNTRIES: ReadonlySet<string> = new Set([
  "AE", "AG", "AO", "AW", "BF", "BI", "BJ", "BO", "BQ", "BS", "BW", "BZ",
  "CD", "CF", "CG", "CI", "CK", "CM", "CW", "DJ", "DM", "ER", "FJ", "GA",
  "GD", "GH", "GM", "GQ", "GY", "HK", "KI", "KM", "KN", "KP", "LY", "ML",
  "MO", "MR", "NR", "NU", "QA", "RW", "SB", "SC", "SL", "SR", "ST", "SX",
  "SY", "TD", "TG", "TK", "TL", "TO", "TV", "UG", "VU", "YE", "ZW",
]);

/** Countries whose carriers need a state or province code. */
const STATE_COUNTRIES: ReadonlySet<string> = new Set(["US", "CA"]);

const normalizeCountry = (code: string): string => code.trim().toUpperCase();

/** True for an empty or all-zero postal code such as "00-000". */
function isPlaceholderPostalCode(postalCode: string): boolean {
  const compact = postalCode.replace(/[\s-]+/g, "");
  return compact.length === 0 || /^0{3,}$/.test(compact);
}

/**
 * Whether an address has what the quote API needs: a street, a city, a
 * two-letter country, a real postal code (unless the country has none) and a
 * state only where carriers need one (US, CA).
 */
function isAddressComplete(form: AddressForm): boolean {
  const country = normalizeCountry(form.countryCode);
  if (!form.street1.trim() || !form.city.trim() || country.length !== 2) {
    return false;
  }
  if (STATE_COUNTRIES.has(country) && !form.state.trim()) return false;
  if (!NON_POSTAL_COUNTRIES.has(country) && isPlaceholderPostalCode(form.postalCode)) {
    return false;
  }
  return true;
}

function getInitials(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

/**
 * Multi-step shipment creation page.
 * Flow: Select User → Addresses → Package → Get Rates → Confirm & Create.
 * Supports auto-selecting a user via ?userCode= query parameter.
 */
export default function CreateShipmentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedUserCode = searchParams.get("userCode");

  // Steps
  const [step, setStep] = useState(1);

  // Step 1: User selection
  const [userSearch, setUserSearch] = useState("");
  const debouncedUserSearch = useDebounce(userSearch, 500);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Step 2: Addresses
  const [pickup, setPickup] = useState({ ...emptyAddress, countryCode: "PL" });
  const [dropoff, setDropoff] = useState({ ...emptyAddress });

  // Step 3: Package
  const [weight, setWeight] = useState<{ value: number; units: "KG" | "LB" }>({
    value: 0,
    units: "KG",
  });
  const [dimensions, setDimensions] = useState<{
    length: number;
    width: number;
    height: number;
    units: "CM" | "IN";
  }>({
    length: 0,
    width: 0,
    height: 0,
    units: "CM",
  });

  // What is in the parcel (MLS #6). The server sets the DHL code from it.
  const [itemCategory, setItemCategory] = useState<ShipmentCategoryKey | "">(
    "",
  );

  // Step 4: Rates
  const [selectedRate, setSelectedRate] = useState<ShippingRate | null>(null);

  // Step 5: Confirm
  const [showBypassDialog, setShowBypassDialog] = useState(false);
  const [bypassPaymentValue, setBypassPaymentValue] =
    useState<ManualPaymentValue>(EMPTY_MANUAL_PAYMENT);

  const [estimateId, setEstimateId] = useState<string | null>(null);

  // Data hooks
  const { data: userData } = useUsers({
    page: 1,
    limit: 20,
    search: debouncedUserSearch || undefined,
  });

  const { data: preselectedUserData } = useUsers({
    search: preselectedUserCode || "",
    limit: 1,
  });
  const preselectedUser =
    preselectedUserData?.users.find(
      (u) => u.userCode === preselectedUserCode,
    ) || null;

  const {
    mutate: getQuote,
    data: quoteData,
    isPending: estimatesPending,
    error: estimatesError,
  } = useShippingQuote();

  const { mutate: createShipment, isPending: createPending } =
    useCreateProxyShipment();
  const { mutate: bypassPayment, isPending: bypassPending } =
    useBypassPayment();

  // Auto-select user from URL param. Adjusted during render rather than in
  // an effect, so the page never paints step 1 first.
  if (preselectedUser && !selectedUser) {
    setSelectedUser(preselectedUser);
    setStep(2);
  }

  /** Fetch live carrier rates for the entered route. */
  const handleGetRates = () => {
    if (!selectedUser) return;

    getQuote(
      {
        targetUserId: selectedUser.id,
        pickup: toCarrierAddress(pickup),
        dropoff: toCarrierAddress(dropoff),
        packages: [{ weight, dimensions }],
      },
      {
        onSuccess: (data) => {
          setEstimateId(data.estimateId ?? null);
          setSelectedRate(null);
          setStep(4);
        },
      },
    );
  };

  /** Creates the shipment on the selected user's behalf. */
  const handleCreate = (bypass: boolean) => {
    if (!selectedUser || !selectedRate) return;

    createShipment(
      {
        targetUserId: selectedUser.id,
        carrierSlug: selectedRate.carrierSlug,
        pickupAddress: toCarrierAddress(pickup),
        dropoffAddress: toCarrierAddress(dropoff),
        packages: [{ weight, dimensions }],
        ...(itemCategory ? { customs: { itemCategory } } : {}),
        rate: {
          serviceType: selectedRate.serviceType,
          serviceName: selectedRate.serviceName,
          carrierPrice: selectedRate.carrierPrice,
          actualPrice: selectedRate.actualPrice,
          currency: selectedRate.currency,
        },
        ...(estimateId ? { estimateId } : {}),
      },
      {
        onSuccess: (created) => {
          if (!bypass) {
            router.push("/dashboard/shipments");
            return;
          }

          if (!created?.id) {
            toast.error(
              "Shipment created, but no id came back — mark it paid from the shipments list.",
            );
            router.push("/dashboard/shipments");
            return;
          }

          bypassPayment(
            {
              shipmentId: created.id,
              data: toBypassPayload(bypassPaymentValue),
            },
            { onSettled: () => router.push("/dashboard/shipments") },
          );
        },
      },
    );
  };

  /** Validate current step before proceeding. */
  const canProceed = useMemo(() => {
    switch (step) {
      case 1:
        return !!selectedUser;
      case 2:
        return isAddressComplete(pickup) && isAddressComplete(dropoff);
      case 3:
        return (
          isShipmentCategory(itemCategory) &&
          weight.value > 0 &&
          dimensions.length > 0 &&
          dimensions.width > 0 &&
          dimensions.height > 0
        );
      case 4:
        return !!selectedRate;
      default:
        return true;
    }
  }, [
    step,
    selectedUser,
    pickup,
    dropoff,
    itemCategory,
    weight,
    dimensions,
    selectedRate,
  ]);

  const stepSummary = (stepId: number): string => {
    if (stepId === step) return "In progress";
    if (stepId > step) return "";
    switch (stepId) {
      case 1:
        return selectedUser?.name ?? "";
      case 2:
        return pickup.city && dropoff.city
          ? `${pickup.city}, ${pickup.countryCode} → ${dropoff.city}, ${dropoff.countryCode}`
          : "";
      case 3:
        return weight.value > 0
          ? [
              shipmentCategoryLabel({ itemCategory }),
              `${weight.value} ${weight.units}`,
            ]
              .filter(Boolean)
              .join(" · ")
          : "";
      case 4:
        return selectedRate
          ? `${selectedRate.serviceName} · ${formatCurrency(selectedRate.currency, selectedRate.actualPrice)}`
          : "";
      default:
        return "";
    }
  };

  const currentStepMeta = STEPS[step - 1];

  return (
    <div className="space-y-5 pb-10">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
            <Link
              href="/dashboard/shipments"
              className="text-primary hover:text-brand-blue-hover hover:underline"
            >
              Shipments
            </Link>
            <ChevronRight className="size-3.5" />
            <span>Create</span>
          </div>
          <h1 className="mt-0.5 flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-[-0.02em] text-admin-ink">
            <Plus className="size-6 text-primary" />
            Create a shipment for a user
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Books on the customer&apos;s behalf. They see it in their account
            and get the usual emails.
          </p>
        </div>
      </div>

      {/* Two-column stepper layout */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* Left Stepper Rail */}
        <Card className="w-full shrink-0 p-2.5 lg:w-[260px]">
          <nav aria-label="Steps">
            <ol className="flex flex-col gap-1">
              {STEPS.map((s) => {
                const done = s.id < step;
                const active = s.id === step;
                const canJump = done;
                const summary = stepSummary(s.id);

                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      disabled={!canJump && !active}
                      aria-current={active ? "step" : undefined}
                      onClick={() => canJump && setStep(s.id)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                        active
                          ? "bg-admin-tint text-primary"
                          : done
                            ? "text-admin-ink hover:bg-muted/60"
                            : "text-muted-foreground opacity-70",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                          done
                            ? "bg-success-bg text-success-fg"
                            : active
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-admin-subtle",
                        )}
                      >
                        {done ? <Check className="size-3.5" /> : s.id}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold leading-5">
                          {s.label}
                        </span>
                        {summary && (
                          <span className="block truncate text-xs font-normal text-muted-foreground">
                            {summary}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </Card>

        {/* Right Active Step Card */}
        <Card className="min-w-0 flex-1">
          <CardHeader>
            <CardTitle>{currentStepMeta.title}</CardTitle>
            <span className="text-[13px] font-medium text-muted-foreground tabular-nums">
              Step {step} of {STEPS.length}
            </span>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Step 1: Select User */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Name, email or user code"
                    aria-label="Find user"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
                  {userData?.users.map((user: User) => {
                    const active = selectedUser?.id === user.id;
                    return (
                      <li key={user.id}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedUser(user)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl border bg-card px-3 py-2.5 text-left transition-colors",
                            active
                              ? "border-2 border-primary bg-admin-tint"
                              : "border-border hover:bg-muted/50",
                          )}
                        >
                          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-info-bg text-[13px] font-bold text-info-fg">
                            {getInitials(user.name)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <strong className="block truncate text-sm font-bold text-admin-ink">
                              {user.name}
                            </strong>
                            <span className="block truncate text-xs text-muted-foreground">
                              {user.email}
                              {user.userCode ? (
                                <>
                                  {" · "}
                                  <span className="font-mono">
                                    {user.userCode}
                                  </span>
                                </>
                              ) : null}
                            </span>
                          </span>
                          <Badge variant={user.is_verified ? "success" : "warning"}>
                            {user.is_verified ? "Verified" : "Unverified"}
                          </Badge>
                        </button>
                      </li>
                    );
                  })}
                  {userData?.users.length === 0 && (
                    <li className="py-6 text-center text-sm text-muted-foreground">
                      No users found.
                    </li>
                  )}
                </ul>
              </div>
            )}

            {/* Step 2: Addresses */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-primary">
                    Pickup address
                  </h3>
                  <AddressFields
                    value={pickup}
                    onChange={setPickup}
                    prefix="pickup"
                  />
                </div>
                <div className="space-y-3 border-t border-admin-line-soft pt-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-primary">
                    Drop-off address
                  </h3>
                  <AddressFields
                    value={dropoff}
                    onChange={setDropoff}
                    prefix="dropoff"
                  />
                </div>
              </div>
            )}

            {/* Step 3: Package Details */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="pkg-category"
                    className="text-[13px] font-semibold text-admin-strong"
                  >
                    What are you shipping?
                  </Label>
                  <Select
                    value={itemCategory}
                    onValueChange={(v) =>
                      setItemCategory(isShipmentCategory(v) ? v : "")
                    }
                  >
                    <SelectTrigger id="pkg-category" className="w-full">
                      <SelectValue placeholder="Choose a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {SHIPMENT_CATEGORIES.map((cat) => (
                        <SelectItem key={cat.key} value={cat.key}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[12px] text-admin-subtle">
                    Categories DHL has no code for are sent to DHL as Other.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="pkg-weight"
                      className="text-[13px] font-semibold text-admin-strong"
                    >
                      Weight
                    </Label>
                    <Input
                      id="pkg-weight"
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={weight.value || ""}
                      onChange={(e) =>
                        setWeight({
                          ...weight,
                          value: parseFloat(e.target.value) || 0,
                        })
                      }
                      placeholder="0.0"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] font-semibold text-admin-strong">
                      Weight unit
                    </Label>
                    <Select
                      value={weight.units}
                      onValueChange={(v) =>
                        setWeight({ ...weight, units: v as "KG" | "LB" })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="KG">KG</SelectItem>
                        <SelectItem value="LB">LB</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="pkg-length"
                      className="text-[13px] font-semibold text-admin-strong"
                    >
                      Length
                    </Label>
                    <Input
                      id="pkg-length"
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={dimensions.length || ""}
                      onChange={(e) =>
                        setDimensions({
                          ...dimensions,
                          length: parseFloat(e.target.value) || 0,
                        })
                      }
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="pkg-width"
                      className="text-[13px] font-semibold text-admin-strong"
                    >
                      Width
                    </Label>
                    <Input
                      id="pkg-width"
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={dimensions.width || ""}
                      onChange={(e) =>
                        setDimensions({
                          ...dimensions,
                          width: parseFloat(e.target.value) || 0,
                        })
                      }
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="pkg-height"
                      className="text-[13px] font-semibold text-admin-strong"
                    >
                      Height
                    </Label>
                    <Input
                      id="pkg-height"
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={dimensions.height || ""}
                      onChange={(e) =>
                        setDimensions({
                          ...dimensions,
                          height: parseFloat(e.target.value) || 0,
                        })
                      }
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] font-semibold text-admin-strong">
                      Unit
                    </Label>
                    <Select
                      value={dimensions.units}
                      onValueChange={(v) =>
                        setDimensions({
                          ...dimensions,
                          units: v as "CM" | "IN",
                        })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CM">CM</SelectItem>
                        <SelectItem value="IN">IN</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Rate Selection */}
            {step === 4 && (
              <div className="space-y-4">
                {estimatesPending ? (
                  <div className="flex items-center justify-center gap-2 py-10">
                    <Loader2 className="size-6 animate-spin text-primary" />
                    <span className="text-sm text-muted-foreground">
                      Fetching rates…
                    </span>
                  </div>
                ) : estimatesError ? (
                  <div className="space-y-3 py-8 text-center">
                    <div className="mls-note mls-note-danger justify-center">
                      <AlertTriangle />
                      <span>
                        {getApiErrorMessage(
                          estimatesError,
                          "Failed to get rates. Check the addresses and try again.",
                        )}
                      </span>
                    </div>
                    <Button variant="outline" onClick={() => setStep(2)}>
                      Edit addresses
                    </Button>
                  </div>
                ) : quoteData?.rates.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No rates available for this route.
                  </p>
                ) : (
                  <>
                    <div className="overflow-hidden rounded-xl border border-border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-10">
                              <span className="sr-only">Select</span>
                            </TableHead>
                            <TableHead>Service</TableHead>
                            <TableHead>Carrier (internal)</TableHead>
                            <TableHead>Transit</TableHead>
                            <TableHead numeric>Carrier cost</TableHead>
                            <TableHead numeric>Price</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {quoteData?.rates.map((rate, index) => {
                            const isSelected =
                              selectedRate?.serviceType === rate.serviceType &&
                              selectedRate?.carrierSlug === rate.carrierSlug;
                            return (
                              <TableRow
                                key={`${rate.carrierSlug}-${rate.serviceType}-${index}`}
                                data-state={isSelected ? "selected" : undefined}
                                className="cursor-pointer"
                                onClick={() => setSelectedRate(rate)}
                              >
                                <TableCell>
                                  <input
                                    type="radio"
                                    name="rate"
                                    checked={isSelected}
                                    onChange={() => setSelectedRate(rate)}
                                    aria-label={rate.serviceName}
                                    className="size-4 accent-primary"
                                  />
                                </TableCell>
                                <TableCell className="font-bold text-admin-ink">
                                  {rate.serviceName}
                                </TableCell>
                                <TableCell className="text-admin-strong">
                                  {rate.carrier}
                                </TableCell>
                                <TableCell className="text-muted-foreground">
                                  {rate.deliveryDescription ?? "—"}
                                </TableCell>
                                <TableCell
                                  numeric
                                  className="text-muted-foreground"
                                >
                                  {formatCurrency(
                                    rate.currency,
                                    rate.carrierPrice,
                                  )}
                                </TableCell>
                                <TableCell
                                  numeric
                                  className="font-bold text-admin-ink"
                                >
                                  {formatCurrency(
                                    rate.currency,
                                    rate.actualPrice,
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>

                    {quoteData?.errors && quoteData.errors.length > 0 && (
                      <div className="mls-note mls-note-warn flex-col gap-1.5">
                        <div className="flex items-center gap-2 font-bold">
                          <AlertTriangle className="size-4 shrink-0" />
                          <span>
                            {quoteData.errors.length} carrier
                            {quoteData.errors.length !== 1 ? "s" : ""} returned
                            no rates
                          </span>
                        </div>
                        <ul className="space-y-0.5 pl-6 text-xs">
                          {quoteData.errors.map((err, i) => (
                            <li key={i}>
                              <strong className="font-semibold">
                                {err.carrier}:
                              </strong>{" "}
                              {err.details}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Step 5: Confirm & Create */}
            {step === 5 && selectedUser && selectedRate && (
              <div className="space-y-4">
                <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-sm">
                  <dt className="text-muted-foreground">User</dt>
                  <dd className="font-semibold text-admin-ink">
                    {selectedUser.name}{" "}
                    {selectedUser.userCode && (
                      <span className="font-mono text-xs text-muted-foreground">
                        · {selectedUser.userCode}
                      </span>
                    )}
                    <span className="block text-xs font-normal text-muted-foreground">
                      {selectedUser.email}
                    </span>
                  </dd>

                  <dt className="text-muted-foreground">From</dt>
                  <dd className="font-semibold text-admin-ink">
                    {pickup.street1}
                    {pickup.street2 ? `, ${pickup.street2}` : ""}, {pickup.city}
                    , {pickup.state} {pickup.postalCode}, {pickup.countryCode}
                  </dd>

                  <dt className="text-muted-foreground">To</dt>
                  <dd className="font-semibold text-admin-ink">
                    {dropoff.street1}
                    {dropoff.street2 ? `, ${dropoff.street2}` : ""},{" "}
                    {dropoff.city}, {dropoff.state} {dropoff.postalCode},{" "}
                    {dropoff.countryCode}
                  </dd>

                  <dt className="text-muted-foreground">Package</dt>
                  <dd className="font-semibold tabular-nums text-admin-ink">
                    {weight.value} {weight.units} · {dimensions.length}×
                    {dimensions.width}×{dimensions.height} {dimensions.units}
                  </dd>

                  <dt className="text-muted-foreground">Service</dt>
                  <dd className="font-semibold tabular-nums text-admin-ink">
                    {selectedRate.serviceName} ({selectedRate.carrier}) ·{" "}
                    {formatCurrency(
                      selectedRate.currency,
                      selectedRate.actualPrice,
                    )}
                  </dd>
                </dl>

                <div className="mls-note mls-note-cust">
                  <Eye />
                  <span>
                    <strong>Customer sees:</strong> the shipment in their
                    account and an invoice to pay before it expires (or a paid
                    invoice if you record a manual payment).
                  </span>
                </div>
              </div>
            )}

            {/* Footer Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-admin-line-soft pt-4">
              <Button
                variant="ghost"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                disabled={step === 1}
              >
                <ChevronLeft className="size-4" />
                Back
              </Button>

              {step < 5 ? (
                <Button
                  onClick={() => {
                    if (step === 3) {
                      handleGetRates();
                    } else {
                      setStep((s) => s + 1);
                    }
                  }}
                  disabled={!canProceed || (step === 3 && estimatesPending)}
                >
                  {step === 3 ? (
                    estimatesPending ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Getting rates…
                      </>
                    ) : (
                      <>
                        Get rates
                        <ChevronRight className="size-4" />
                      </>
                    )
                  ) : (
                    <>
                      Continue
                      <ChevronRight className="size-4" />
                    </>
                  )}
                </Button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    disabled={createPending || bypassPending}
                    onClick={() => setShowBypassDialog(true)}
                  >
                    <Banknote className="size-4" />
                    Create &amp; record payment
                  </Button>
                  <Button
                    disabled={createPending || bypassPending}
                    onClick={() => handleCreate(false)}
                  >
                    {createPending && (
                      <Loader2 className="size-4 animate-spin" />
                    )}
                    Create shipment
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bypass Payment Dialog */}
      <Dialog open={showBypassDialog} onOpenChange={setShowBypassDialog}>
        <DialogContent className="sm:max-w-[540px]">
          <DialogHeader className="gap-3">
            <div className="inline-flex size-11 items-center justify-center rounded-[14px] bg-success-bg text-success-fg">
              <Banknote className="size-5" />
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-[19px] leading-[26px] font-bold text-admin-ink">
                Create &amp; record payment
              </DialogTitle>
              <DialogDescription>
                Creates the shipment and immediately marks it paid without the
                user paying online. Record where the money arrived.
              </DialogDescription>
            </div>
          </DialogHeader>

          <ManualPaymentFields
            value={bypassPaymentValue}
            onChange={setBypassPaymentValue}
            idPrefix="new-bypass"
          />

          <DialogFooter className="pt-1">
            <Button
              variant="ghost"
              onClick={() => setShowBypassDialog(false)}
              disabled={createPending || bypassPending}
            >
              Cancel
            </Button>
            <Button
              disabled={
                !isManualPaymentValid(bypassPaymentValue) ||
                createPending ||
                bypassPending
              }
              onClick={() => {
                setShowBypassDialog(false);
                handleCreate(true);
              }}
            >
              {(createPending || bypassPending) && (
                <Loader2 className="size-4 animate-spin" />
              )}
              Create &amp; record payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Address Form Subcomponent ─────────────────────────────────────

interface AddressFormProps {
  value: AddressForm;
  onChange: (value: AddressForm) => void;
  prefix: string;
}

/**
 * Reusable address form for pickup and dropoff sections.
 */
function AddressFields({ value, onChange, prefix }: AddressFormProps) {
  const update = (field: keyof AddressForm, val: string | boolean) => {
    onChange({ ...value, [field]: val });
  };
  const country = normalizeCountry(value.countryCode);
  const stateRequired = STATE_COUNTRIES.has(country);
  const postalRequired = !NON_POSTAL_COUNTRIES.has(country);
  const postalLooksFake =
    postalRequired &&
    value.postalCode.trim() !== "" &&
    isPlaceholderPostalCode(value.postalCode);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="space-y-1.5 sm:col-span-2">
        <Label
          htmlFor={`${prefix}-street1`}
          className="text-[13px] font-semibold text-admin-strong"
        >
          Street address
        </Label>
        <Input
          id={`${prefix}-street1`}
          value={value.street1}
          onChange={(e) => update("street1", e.target.value)}
          placeholder="123 Main St"
        />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label
          htmlFor={`${prefix}-street2`}
          className="text-[13px] font-semibold text-admin-strong"
        >
          Street 2{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id={`${prefix}-street2`}
          value={value.street2}
          onChange={(e) => update("street2", e.target.value)}
          placeholder="Apt 4B"
        />
      </div>
      <div className="space-y-1.5">
        <Label
          htmlFor={`${prefix}-city`}
          className="text-[13px] font-semibold text-admin-strong"
        >
          City
        </Label>
        <Input
          id={`${prefix}-city`}
          value={value.city}
          onChange={(e) => update("city", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label
          htmlFor={`${prefix}-state`}
          className="text-[13px] font-semibold text-admin-strong"
        >
          State / Province{" "}
          {!stateRequired && (
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          )}
        </Label>
        <Input
          id={`${prefix}-state`}
          value={value.state}
          onChange={(e) => update("state", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label
          htmlFor={`${prefix}-postalCode`}
          className="text-[13px] font-semibold text-admin-strong"
        >
          Postal code{" "}
          {!postalRequired && (
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          )}
        </Label>
        <Input
          id={`${prefix}-postalCode`}
          value={value.postalCode}
          onChange={(e) => update("postalCode", e.target.value)}
        />
        {postalLooksFake && (
          <p className="text-xs text-destructive">
            Enter the real postal code. Carriers reject all-zero codes.
          </p>
        )}
      </div>
      <div className="space-y-1.5">
        <Label
          htmlFor={`${prefix}-countryCode`}
          className="text-[13px] font-semibold text-admin-strong"
        >
          Country code
        </Label>
        <Input
          id={`${prefix}-countryCode`}
          value={value.countryCode}
          onChange={(e) => update("countryCode", e.target.value)}
          placeholder="PL"
          maxLength={2}
        />
      </div>
      <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-3 sm:col-span-2">
        <Checkbox
          id={`${prefix}-residential`}
          checked={value.residential}
          onChange={(e) => update("residential", e.target.checked)}
          className="mt-0.5"
        />
        <div className="space-y-0.5">
          <Label
            htmlFor={`${prefix}-residential`}
            className="cursor-pointer text-sm font-semibold text-admin-ink"
          >
            Residential address
          </Label>
          <p className="text-xs text-muted-foreground">
            Carriers price residential delivery differently — getting this
            wrong changes the quote.
          </p>
        </div>
      </div>
    </div>
  );
}
