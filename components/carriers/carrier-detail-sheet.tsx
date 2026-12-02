import { useState, useEffect } from "react";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  AlertTriangle,
  Check,
  Globe2,
  Link2,
  Loader2,
  Lock,
  Percent,
  Table2,
  Trash2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ALWAYS_MANUAL_SLUGS,
  CARRIER_SLUGS,
  RATE_CARD_CARRIER_SLUGS,
} from "@/lib/api/carriers/constants";
import CommissionEditor from "./commission-editor";
import RateCardEditor from "./rate-card-editor";
import { RoutingRulesEditor } from "./routing-rules-editor";
import ThresholdEditor from "./threshold-editor";
import {
  Carrier,
  CarrierRoutingRules,
  CreateCarrierPayload,
  UpdateCarrierPayload,
  UpdateCommissionsPayload,
} from "@/types/carriers";
import {
  useCreateCarrier,
  useDeleteCarrier,
  useSaveCarrierSettings,
} from "@/hooks/carriers/use-carriers";
import { useCarrierCommissionSettings } from "@/hooks/settings/use-settings";
import { useCan } from "@/components/auth/can";
import { CarrierCommissionSettings } from "@/types/settings";

interface CarrierDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  carrier: Carrier | null; // null = Create Mode, object = Edit Mode
}

const defaultCommissions: UpdateCommissionsPayload = {
  local: { type: "PERCENT", value: 0 },
  export: { type: "PERCENT", value: 0 },
  import: { type: "PERCENT", value: 0 },
  international: { type: "PERCENT", value: 0 },
};

const defaultSettings: Partial<CarrierCommissionSettings> = {
  minRateThresholdPln: null,
  minFlatCommissionPln: null,
  isEurManual: false,
  minRateThresholdEur: null,
  minFlatCommissionEur: null,
  localMinRatePln: null,
  localMinFlatPln: null,
  isLocalEurManual: false,
  localMinRateEur: null,
  localMinFlatEur: null,
  exportMinRatePln: null,
  exportMinFlatPln: null,
  isExportEurManual: false,
  exportMinRateEur: null,
  exportMinFlatEur: null,
  importMinRatePln: null,
  importMinFlatPln: null,
  isImportEurManual: false,
  importMinRateEur: null,
  importMinFlatEur: null,
  intlMinRatePln: null,
  intlMinFlatPln: null,
  isIntlEurManual: false,
  intlMinRateEur: null,
  intlMinFlatEur: null,
};

export default function CarrierDetailSheet({
  open,
  onOpenChange,
  carrier,
}: CarrierDetailSheetProps) {
  const isEditMode = !!carrier;
  const hasRateCard =
    isEditMode && RATE_CARD_CARRIER_SLUGS.includes(carrier.slug);

  const { mutateAsync: createAsync, isPending: isCreating } =
    useCreateCarrier();
  const { mutateAsync: saveSettingsAsync, isPending: isSaving } =
    useSaveCarrierSettings();
  // Thresholds also need `staff:write` on the server. Sending them without it
  // would refuse the whole save, so they are left out instead.
  const { can } = useCan();
  const canEditThresholds = can("staff:write");
  const { mutate: remove, isPending: isDeleting } = useDeleteCarrier();

  const { data: serverSettings } = useCarrierCommissionSettings(
    isEditMode ? carrier.id : null,
  );

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCustomSlug, setIsCustomSlug] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<CreateCarrierPayload>>({
    name: "",
    slug: "",
    baseUrl: "",
    apiKey: "",
    apiSecret: "",
    isActive: true,
  });
  // Manual fulfilment: staff book this carrier's labels by hand.
  const [manualFulfilment, setManualFulfilment] = useState(false);

  const [commissions, setCommissions] =
    useState<UpdateCommissionsPayload>(defaultCommissions);

  const [settings, setSettings] =
    useState<Partial<CarrierCommissionSettings>>(defaultSettings);
  const [routingRules, setRoutingRules] = useState<CarrierRoutingRules>({});

  // Load carrier data when opening in edit mode
  useEffect(() => {
    if (carrier) {
      setFormData({
        name: carrier.name,
        slug: carrier.slug || "",
        baseUrl: carrier.baseUrl || "",
        apiKey: "",
        apiSecret: "",
        isActive: carrier.isActive,
      });
      setManualFulfilment(carrier.fulfilmentMode === "MANUAL");
      setIsCustomSlug(
        !!carrier.slug && !CARRIER_SLUGS.some((s) => s.id === carrier.slug),
      );
      setCommissions({
        local: carrier.localCommission || { type: "PERCENT", value: 0 },
        export: carrier.exportCommission || { type: "PERCENT", value: 0 },
        import: carrier.importCommission || { type: "PERCENT", value: 0 },
        international: carrier.internationalCommission || {
          type: "PERCENT",
          value: 0,
        },
      });
      setRoutingRules(
        carrier.routingRules ??
          carrier.defaultRoutingRules ?? {
            allowedOrigins: "ALL",
            excludedOrigins: [],
            allowedDestinations: "ALL",
            excludedDestinations: [],
            excludedCountries: [],
          },
      );
    } else {
      setFormData({
        name: "",
        slug: "",
        baseUrl: "",
        apiKey: "",
        apiSecret: "",
        isActive: true,
      });
      setManualFulfilment(false);
      setIsCustomSlug(false);
      setCommissions(defaultCommissions);
      setSettings(defaultSettings);
      setRoutingRules({
        allowedOrigins: "ALL",
        excludedOrigins: [],
        allowedDestinations: "ALL",
        excludedDestinations: [],
        excludedCountries: [],
      });
    }
  }, [carrier, open]);

  // Hydrate commission thresholds separately so background refetches never
  // overwrite unsaved edits in profile, commissions, or routing rules.
  useEffect(() => {
    if (carrier && serverSettings) {
      setSettings(serverSettings as Partial<CarrierCommissionSettings>);
    }
  }, [carrier, serverSettings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (isEditMode && carrier) {
        const payload: UpdateCarrierPayload = {
          name: formData.name,
          slug: formData.slug,
          baseUrl: formData.baseUrl || undefined,
          isActive: formData.isActive,
          fulfilmentMode: manualFulfilment ? "MANUAL" : "AUTOMATIC",
        };
        // Only include secrets if they were changed (non-empty)
        if (formData.apiKey) payload.apiKey = formData.apiKey;
        if (formData.apiSecret) payload.apiSecret = formData.apiSecret;

        // One write: profile, commissions and thresholds save together or
        // not at all, so a failure can no longer leave the carrier half-saved.
        await saveSettingsAsync({
          id: carrier.id,
          body: {
            profile: payload,
            commissions,
            routingRules,
            ...(canEditThresholds && { thresholds: settings }),
          },
        });
      } else {
        const payload: CreateCarrierPayload = {
          name: formData.name as string,
          slug: formData.slug as string,
          baseUrl: formData.baseUrl || undefined,
          apiKey: formData.apiKey || undefined,
          apiSecret: formData.apiSecret || undefined,
          isActive: formData.isActive,
        };

        const newCarrier = await createAsync(payload);
        if (newCarrier?.id) {
          await saveSettingsAsync({
            id: newCarrier.id,
            body: {
              commissions,
              routingRules,
              ...(canEditThresholds && { thresholds: settings }),
            },
          });
        }
      }
      onOpenChange(false);
    } catch {
      // Errors are handled by the hooks toasts natively
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (carrier) {
      remove(carrier.id);
      setDeleteConfirmOpen(false);
      onOpenChange(false);
    }
  };

  const isLoading = isCreating || isDeleting || isSaving || isSubmitting;
  const isAlwaysManual = !!carrier && ALWAYS_MANUAL_SLUGS.includes(carrier.slug);

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full p-0 sm:max-w-[780px]">
          <SheetHeader className="shrink-0">
            <span className="mls-eyebrow">
              {isEditMode ? "Carrier" : "New carrier"}
            </span>
            <SheetTitle className="mt-0.5 flex flex-wrap items-center gap-2 text-[22px] leading-7">
              <span>{isEditMode ? carrier.name : "Add carrier"}</span>
              {isEditMode && (
                <>
                  <StatusBadge
                    kind="flow"
                    status={carrier.isActive ? "ACTIVE" : "INACTIVE"}
                    label={carrier.isActive ? "Active" : "Inactive"}
                    tone={carrier.isActive ? "success" : "neutral"}
                  />
                  {isAlwaysManual ? (
                    <Badge variant="violet">Manual (always)</Badge>
                  ) : manualFulfilment ? (
                    <Badge variant="neutral">Manual</Badge>
                  ) : (
                    <Badge variant="info">Automatic</Badge>
                  )}
                </>
              )}
            </SheetTitle>
            <SheetDescription>
              {isEditMode
                ? "Manage carrier integration details, commissions and rate cards."
                : "Configure a new shipping provider integration."}
            </SheetDescription>
          </SheetHeader>

          <form
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col"
          >
            <SheetBody>
              <Tabs defaultValue="details" className="flex-1">
                <TabsList
                  className={`grid w-full ${hasRateCard ? "grid-cols-4" : "grid-cols-3"}`}
                >
                  <TabsTrigger value="details">
                    <Link2 className="size-3.5" />
                    Integration
                  </TabsTrigger>
                  <TabsTrigger value="routing">
                    <Globe2 className="size-3.5" />
                    Exceptions
                  </TabsTrigger>
                  <TabsTrigger value="commissions">
                    <Percent className="size-3.5" />
                    Commissions
                  </TabsTrigger>
                  {hasRateCard && (
                    <TabsTrigger value="rate-card">
                      <Table2 className="size-3.5" />
                      Rate card
                    </TabsTrigger>
                  )}
                </TabsList>

                <TabsContent value="details" className="space-y-4">
                  {isEditMode && carrier.isConfigured === false && (
                    <div className="mls-note mls-note-warn">
                      <AlertTriangle />
                      <div>
                        <p className="font-bold">Not configured on the server</p>
                        <p className="mt-0.5 font-normal">
                          The server this dashboard talks to cannot quote{" "}
                          {carrier.name}, so it is never offered, even when
                          active.
                          {carrier.slug === "dpd"
                            ? " Set DPD_LOGIN, DPD_PASSWORD and DPD_MASTER_FID in the server environment and restart it."
                            : " It needs no credentials, so the server is running an older build: deploy the latest dev and reload. The server's /health page lists the carriers it can quote."}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="name">Carrier name *</Label>
                      <Input
                        id="name"
                        required
                        placeholder="e.g. FedEx"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="slug">Programmatic slug *</Label>
                      <Select
                        value={
                          isCustomSlug
                            ? "other"
                            : CARRIER_SLUGS.some((s) => s.id === formData.slug)
                              ? formData.slug
                              : ""
                        }
                        onValueChange={(value) => {
                          if (value === "other") {
                            setIsCustomSlug(true);
                            setFormData({ ...formData, slug: "" });
                          } else {
                            setIsCustomSlug(false);
                            setFormData({ ...formData, slug: value });
                          }
                        }}
                      >
                        <SelectTrigger id="slug">
                          <SelectValue placeholder="Select a carrier adapter" />
                        </SelectTrigger>
                        <SelectContent>
                          {CARRIER_SLUGS.map((slug) => (
                            <SelectItem key={slug.id} value={slug.id}>
                              {slug.name}
                            </SelectItem>
                          ))}
                          <SelectItem
                            value="other"
                            className="font-medium text-brand-blue"
                          >
                            Other / Custom...
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {isCustomSlug && (
                    <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1">
                      <Label
                        htmlFor="custom-slug"
                        className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                      >
                        Custom slug name
                      </Label>
                      <Input
                        id="custom-slug"
                        placeholder="e.g. ups, dpd"
                        className="font-mono"
                        value={formData.slug}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            slug: e.target.value
                              .toLowerCase()
                              .replace(/\s+/g, "-"),
                          })
                        }
                      />
                      {formData.slug &&
                        formData.name &&
                        !formData.slug.includes(
                          formData.name.toLowerCase().replace(/\s+/g, "-"),
                        ) && (
                          <p className="text-xs font-medium text-danger-fg">
                            Slug must include the carrier name (
                            {formData.name.toLowerCase().replace(/\s+/g, "-")})
                          </p>
                        )}
                    </div>
                  )}

                  <p className="text-xs text-muted-foreground">
                    Maps this carrier to its backend integration adapter.
                  </p>

                  <div className="space-y-1.5">
                    <Label htmlFor="baseUrl">Base URL</Label>
                    <Input
                      id="baseUrl"
                      className="font-mono"
                      placeholder="https://api.fedex.com"
                      value={formData.baseUrl}
                      onChange={(e) =>
                        setFormData({ ...formData, baseUrl: e.target.value })
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="apiKey">API key</Label>
                      <Input
                        id="apiKey"
                        type="password"
                        className="font-mono"
                        placeholder={isEditMode ? "Unchanged" : "Optional"}
                        value={formData.apiKey}
                        onChange={(e) =>
                          setFormData({ ...formData, apiKey: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="apiSecret">API secret</Label>
                      <Input
                        id="apiSecret"
                        type="password"
                        className="font-mono"
                        placeholder={isEditMode ? "Unchanged" : "Optional"}
                        value={formData.apiSecret}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            apiSecret: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Lock className="size-3.5 shrink-0" />
                    Secrets are never shown again after saving. Type a new value
                    to replace.
                  </p>

                  <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background/60 p-4">
                    <div className="space-y-0.5">
                      <Label className="text-sm font-bold text-admin-ink">
                        Active
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Enable or disable this carrier integration.
                      </p>
                    </div>
                    <Switch
                      checked={formData.isActive}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, isActive: checked })
                      }
                    />
                  </div>

                  {isEditMode && (
                    <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background/60 p-4">
                      <div className="space-y-0.5">
                        <Label
                          htmlFor="carrier-manual"
                          className="text-sm font-bold text-admin-ink"
                        >
                          Fulfilment:{" "}
                          {manualFulfilment || isAlwaysManual
                            ? "Manual"
                            : "Automatic"}
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          {isAlwaysManual
                            ? "Momentum has no carrier system, so its shipments are always prepared by staff under Labels to prepare."
                            : "Manual: customers still see prices and pay, but no label is created automatically. Each paid shipment waits under Labels to prepare for staff to book it on the carrier's website. Applies to shipments paid after you save."}
                        </p>
                      </div>
                      <Switch
                        id="carrier-manual"
                        checked={manualFulfilment || isAlwaysManual}
                        disabled={isAlwaysManual}
                        onCheckedChange={setManualFulfilment}
                      />
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="routing" className="pb-6">
                  <RoutingRulesEditor
                    carrierName={formData.name || carrier?.name || "Carrier"}
                    value={routingRules}
                    defaults={carrier?.defaultRoutingRules}
                    onChange={setRoutingRules}
                  />
                </TabsContent>

                <TabsContent value="commissions" className="pb-6">
                  <CommissionEditor
                    commissions={commissions}
                    onChange={setCommissions}
                  />

                  <hr className="my-6 border-t border-admin-line-soft" />

                  <ThresholdEditor settings={settings} onChange={setSettings} />
                </TabsContent>

                {hasRateCard && (
                  <TabsContent value="rate-card" className="pb-6">
                    <RateCardEditor
                      slug={carrier.slug}
                      carrierName={carrier.name}
                    />
                  </TabsContent>
                )}
              </Tabs>
            </SheetBody>

            <SheetFooter className="shrink-0">
              {isEditMode && (
                <Button
                  type="button"
                  variant="destructive-outline"
                  className="mr-auto"
                  onClick={() => setDeleteConfirmOpen(true)}
                  disabled={isLoading}
                >
                  <Trash2 className="size-4" />
                  Delete carrier
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  isLoading ||
                  !formData.name ||
                  !formData.slug ||
                  (isCustomSlug &&
                    !formData.slug.includes(
                      formData.name.toLowerCase().replace(/\s+/g, "-"),
                    ))
                }
              >
                {isLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Check className="size-4" />
                )}
                {isEditMode ? "Save changes" : "Create carrier"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title={`Delete ${carrier?.name}?`}
        description="This action cannot be undone. If the carrier has active shipments, deletion will be blocked by the system."
        confirmLabel="Delete Carrier"
        destructive
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />
    </>
  );
}
