import { CarrierCommissionSettings } from "@/types/settings";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Globe,
  Truck,
  MapPin,
  ArrowRightLeft,
  ShieldAlert,
} from "lucide-react";

interface ThresholdEditorProps {
  settings: Partial<CarrierCommissionSettings>;
  onChange: (settings: Partial<CarrierCommissionSettings>) => void;
}

export default function ThresholdEditor({
  settings,
  onChange,
}: ThresholdEditorProps) {
  // Inputs give strings; the server validates numbers, so a typed value was
  // refused until it is converted here. Empty means "no threshold".
  const handleUpdate = (
    field: keyof CarrierCommissionSettings,
    value: string | boolean,
  ) => {
    const next =
      typeof value === "boolean" ? value : value === "" ? null : Number(value);
    onChange({ ...settings, [field]: next });
  };

  const stages = [
    {
      key: "local",
      title: "Local (PL → PL)",
      icon: MapPin,
      color: "text-brand-blue",
      prefix: "local",
    },
    {
      key: "export",
      title: "Export (PL → World)",
      icon: ArrowRightLeft,
      color: "text-warning-fg",
      prefix: "export",
    },
    {
      key: "import",
      title: "Import (World → PL)",
      icon: Truck,
      color: "text-success-fg",
      prefix: "import",
    },
    {
      key: "international",
      title: "International",
      icon: Globe,
      color: "text-violet-fg",
      prefix: "intl",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <ShieldAlert className="size-4 text-brand-blue" />
        <h3 className="text-base font-bold text-admin-ink">
          Minimum thresholds &amp; maximum caps
        </h3>
      </div>

      {/* Carrier Fallback */}
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-sm font-bold">Carrier fallback</CardTitle>
          <CardDescription>
            Applies if no route-specific threshold is set.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3.5 pt-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">
                Min rate threshold (PLN)
              </Label>
              <Input
                type="number"
                min="0"
                step="any"
                className="h-9"
                placeholder="No threshold"
                value={settings.minRateThresholdPln ?? ""}
                onChange={(e) =>
                  handleUpdate("minRateThresholdPln", e.target.value)
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">
                Flat commission (PLN)
              </Label>
              <Input
                type="number"
                min="0"
                step="any"
                className="h-9"
                placeholder="None"
                value={settings.minFlatCommissionPln ?? ""}
                onChange={(e) =>
                  handleUpdate("minFlatCommissionPln", e.target.value)
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">
                Maximum commission (PLN)
              </Label>
              <Input
                type="number"
                min="0"
                step="any"
                className="h-9"
                placeholder="No cap"
                value={settings.maxFlatCommissionPln ?? ""}
                onChange={(e) =>
                  handleUpdate("maxFlatCommissionPln", e.target.value)
                }
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3">
            <div className="space-y-0.5">
              <Label className="text-xs font-bold text-admin-ink">
                Manual EUR override
              </Label>
              <p className="text-xs text-muted-foreground">
                Disable auto-conversion to set manual EUR values.
              </p>
            </div>
            <Switch
              checked={settings.isEurManual || false}
              onCheckedChange={(checked) =>
                handleUpdate("isEurManual", checked)
              }
            />
          </div>
          {settings.isEurManual && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 animate-in fade-in slide-in-from-top-1">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Min rate threshold (EUR)
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  className="h-9"
                  value={settings.minRateThresholdEur ?? ""}
                  onChange={(e) =>
                    handleUpdate("minRateThresholdEur", e.target.value)
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Flat commission (EUR)
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  className="h-9"
                  value={settings.minFlatCommissionEur ?? ""}
                  onChange={(e) =>
                    handleUpdate("minFlatCommissionEur", e.target.value)
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Maximum commission (EUR)
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  className="h-9"
                  placeholder="Auto"
                  value={settings.maxFlatCommissionEur ?? ""}
                  onChange={(e) =>
                    handleUpdate("maxFlatCommissionEur", e.target.value)
                  }
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Route-Specific Minimums */}
      {stages.map((stage) => {
        const pre = stage.prefix;
        const ratePln = `${pre}MinRatePln` as keyof CarrierCommissionSettings;
        const flatPln = `${pre}MinFlatPln` as keyof CarrierCommissionSettings;
        const maxPln = `${pre}MaxFlatPln` as keyof CarrierCommissionSettings;
        const rateEur = `${pre}MinRateEur` as keyof CarrierCommissionSettings;
        const flatEur = `${pre}MinFlatEur` as keyof CarrierCommissionSettings;
        const maxEur = `${pre}MaxFlatEur` as keyof CarrierCommissionSettings;
        const isMan =
          `is${pre.charAt(0).toUpperCase() + pre.slice(1)}EurManual` as keyof CarrierCommissionSettings;

        return (
          <Card key={stage.key}>
            <CardHeader className="py-3">
              <CardTitle className="text-sm font-bold">
                <stage.icon className={`size-4 ${stage.color}`} />
                {stage.title} route
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5 pt-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Min rate (PLN)
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="any"
                    className="h-9"
                    placeholder="No threshold"
                    value={(settings[ratePln] as number) ?? ""}
                    onChange={(e) => handleUpdate(ratePln, e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Flat commission (PLN)
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="any"
                    className="h-9"
                    placeholder="None"
                    value={(settings[flatPln] as number) ?? ""}
                    onChange={(e) => handleUpdate(flatPln, e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Maximum commission (PLN)
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="any"
                    className="h-9"
                    placeholder="No cap"
                    value={(settings[maxPln] as number) ?? ""}
                    onChange={(e) => handleUpdate(maxPln, e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3">
                <Label className="text-xs font-bold text-admin-ink">
                  Manual EUR override
                </Label>
                <Switch
                  checked={(settings[isMan] as boolean) || false}
                  onCheckedChange={(checked) => handleUpdate(isMan, checked)}
                />
              </div>
              {settings[isMan] && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 animate-in fade-in slide-in-from-top-1">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Min rate (EUR)
                    </Label>
                    <Input
                      type="number"
                      min="0"
                      step="any"
                      className="h-9"
                      value={(settings[rateEur] as number) ?? ""}
                      onChange={(e) => handleUpdate(rateEur, e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Flat commission (EUR)
                    </Label>
                    <Input
                      type="number"
                      min="0"
                      step="any"
                      className="h-9"
                      value={(settings[flatEur] as number) ?? ""}
                      onChange={(e) => handleUpdate(flatEur, e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Max commission (EUR)
                    </Label>
                    <Input
                      type="number"
                      min="0"
                      step="any"
                      className="h-9"
                      placeholder="Auto"
                      value={(settings[maxEur] as number) ?? ""}
                      onChange={(e) => handleUpdate(maxEur, e.target.value)}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
