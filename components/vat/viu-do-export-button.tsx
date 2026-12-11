"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "react-hot-toast";
import { exportViuDoCsv } from "@/lib/api/admin/vat";
import { getApiErrorMessage } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ViuDoExportButton({
  variant = "outline",
  size = "sm",
}: {
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg";
}) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentQuarter = (Math.floor(now.getMonth() / 3) + 1) as 1 | 2 | 3 | 4;

  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(String(currentYear));
  const [quarter, setQuarter] = useState<string>(String(currentQuarter));
  const [isExporting, setIsExporting] = useState(false);

  const years = [currentYear + 1, currentYear, currentYear - 1, currentYear - 2];

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await exportViuDoCsv(Number(year), Number(quarter) as 1 | 2 | 3 | 4);
      toast.success(`Exported VIU-DO CSV for ${year}-Q${quarter}`);
      setOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not export VIU-DO CSV"));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <Button type="button" variant={variant} size={size} onClick={() => setOpen(true)}>
        <Download className="size-4" />
        Export VIU-DO CSV
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Export quarterly VIU-DO (OSS VAT)</DialogTitle>
            <DialogDescription>
              Downloads a CSV of all OSS-taxed orders (departure country, OSS rate,
              net, VAT, and PLN equivalents) for the accountant&apos;s quarterly VIU-DO return.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="viudo-year" className="text-xs font-semibold text-admin-strong">
                Year
              </Label>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger id="viudo-year">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {years.map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="viudo-quarter" className="text-xs font-semibold text-admin-strong">
                Quarter
              </Label>
              <Select value={quarter} onValueChange={setQuarter}>
                <SelectTrigger id="viudo-quarter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Q1 (Jan – Mar)</SelectItem>
                  <SelectItem value="2">Q2 (Apr – Jun)</SelectItem>
                  <SelectItem value="3">Q3 (Jul – Sep)</SelectItem>
                  <SelectItem value="4">Q4 (Oct – Dec)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleExport} disabled={isExporting}>
              {isExporting ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              Download CSV
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
