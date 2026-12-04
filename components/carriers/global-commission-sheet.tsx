import { useState } from "react";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Can } from "@/components/auth/can";
import { Check, Loader2, ShieldAlert } from "lucide-react";
import { GlobalCommissionSettings } from "@/types/settings";
import {
  useGlobalCommissionSettings,
  useUpdateGlobalCommissionSettings,
} from "@/hooks/settings/use-settings";

interface GlobalCommissionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function GlobalCommissionSheet({
  open,
  onOpenChange,
}: GlobalCommissionSheetProps) {
  const { data: serverSettings, isLoading: isFetching } =
    useGlobalCommissionSettings();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full p-0 sm:max-w-md">
        <SheetHeader className="shrink-0">
          <span className="mls-eyebrow">Configuration</span>
          <SheetTitle className="mt-0.5 flex items-center gap-2 text-[22px] leading-7">
            <ShieldAlert className="size-5 text-brand-blue" />
            Global commission
          </SheetTitle>
          <SheetDescription>
            Universal fallback thresholds. These apply if a carrier has no
            active overriding rules.
          </SheetDescription>
        </SheetHeader>

        {isFetching ? (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="size-6 animate-spin text-brand-blue" />
          </div>
        ) : (
          // Mounted each time the sheet opens, so it starts from the saved values.
          <GlobalCommissionForm
            initial={serverSettings}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function GlobalCommissionForm({
  initial,
  onDone,
}: {
  initial?: Partial<GlobalCommissionSettings>;
  onDone: () => void;
}) {
  const { mutateAsync: updateAsync, isPending: isUpdating } =
    useUpdateGlobalCommissionSettings();

  const [settings, setSettings] = useState<Partial<GlobalCommissionSettings>>(
    initial ?? {
      minRatePln: null,
      minFlatPln: null,
      maxFlatPln: null,
      isEurManual: false,
      minRateEur: null,
      minFlatEur: null,
      maxFlatEur: null,
    },
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateAsync(settings);
      onDone();
    } catch {
      // The mutation hook already shows the error toast.
    }
  };

  // Inputs give strings; the server validates numbers. Empty means "none".
  const handleUpdate = (
    field: keyof GlobalCommissionSettings,
    value: string | boolean,
  ) => {
    const next =
      typeof value === "boolean" ? value : value === "" ? null : Number(value);
    setSettings((prev) => ({ ...prev, [field]: next }));
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <SheetBody>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">
              Min rate threshold (PLN)
            </Label>
            <Input
              type="number"
              min="0"
              step="any"
              placeholder="No threshold"
              value={settings.minRatePln ?? ""}
              onChange={(e) => handleUpdate("minRatePln", e.target.value)}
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
              placeholder="None"
              value={settings.minFlatPln ?? ""}
              onChange={(e) => handleUpdate("minFlatPln", e.target.value)}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs text-muted-foreground">
              Maximum commission (PLN)
            </Label>
            <Input
              type="number"
              min="0"
              step="any"
              placeholder="No cap"
              value={settings.maxFlatPln ?? ""}
              onChange={(e) => handleUpdate("maxFlatPln", e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background/60 p-4">
          <div className="space-y-0.5">
            <Label className="text-sm font-bold text-admin-ink">
              Manual EUR override
            </Label>
            <p className="text-xs text-muted-foreground">
              Disable auto-conversion to EUR.
            </p>
          </div>
          <Switch
            checked={settings.isEurManual || false}
            onCheckedChange={(checked) => handleUpdate("isEurManual", checked)}
          />
        </div>

        {settings.isEurManual && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 animate-in fade-in slide-in-from-top-1">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">
                Min rate threshold (EUR)
              </Label>
              <Input
                type="number"
                min="0"
                step="any"
                placeholder="No threshold"
                value={settings.minRateEur ?? ""}
                onChange={(e) => handleUpdate("minRateEur", e.target.value)}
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
                placeholder="None"
                value={settings.minFlatEur ?? ""}
                onChange={(e) => handleUpdate("minFlatEur", e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs text-muted-foreground">
                Maximum commission (EUR)
              </Label>
              <Input
                type="number"
                min="0"
                step="any"
                placeholder="Auto from PLN (empty = no cap)"
                value={settings.maxFlatEur ?? ""}
                onChange={(e) => handleUpdate("maxFlatEur", e.target.value)}
              />
            </div>
          </div>
        )}
      </SheetBody>

      <SheetFooter className="shrink-0">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Can do="staff:write" fallback="disable">
          <Button type="submit" disabled={isUpdating}>
            {isUpdating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            Save global rules
          </Button>
        </Can>
      </SheetFooter>
    </form>
  );
}
