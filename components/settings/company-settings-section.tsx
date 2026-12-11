"use client";

import React, { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Can } from "@/components/auth/can";
import {
  useCompanySettings,
  useUpdateCompanySettings,
} from "@/hooks/admin/use-company-settings";
import type { CompanySettings } from "@/lib/api/admin/company";

function CompanySettingsForm({ initial }: { initial: CompanySettings }) {
  const [form, setForm] = useState<CompanySettings>(initial);
  const { mutate, isPending } = useUpdateCompanySettings();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutate({
      ...form,
      apartmentNumber: form.apartmentNumber?.trim() || null,
      nip: form.nip?.trim() || null,
      email: form.email?.trim() || null,
      phone: form.phone?.trim() || null,
    });
  };

  return (
    <Can do="staff:write" fallback="disable">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="company-name">Legal company name *</Label>
            <Input
              id="company-name"
              required
              value={form.companyName}
              onChange={(e) =>
                setForm((p) => ({ ...p, companyName: e.target.value }))
              }
              placeholder="Momentum Logistics Services Sp. z o.o."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="company-street">Street *</Label>
            <Input
              id="company-street"
              required
              value={form.street}
              onChange={(e) =>
                setForm((p) => ({ ...p, street: e.target.value }))
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="company-building">Building no.</Label>
              <Input
                id="company-building"
                value={form.buildingNumber}
                onChange={(e) =>
                  setForm((p) => ({ ...p, buildingNumber: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="company-apt">Apt / Suite</Label>
              <Input
                id="company-apt"
                value={form.apartmentNumber ?? ""}
                onChange={(e) =>
                  setForm((p) => ({ ...p, apartmentNumber: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="company-postal">Postal code *</Label>
            <Input
              id="company-postal"
              required
              value={form.postalCode}
              onChange={(e) =>
                setForm((p) => ({ ...p, postalCode: e.target.value }))
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="company-city">City *</Label>
            <Input
              id="company-city"
              required
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="company-country">Country (ISO-2) *</Label>
            <Input
              id="company-country"
              required
              maxLength={2}
              className="uppercase"
              value={form.countryCode}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  countryCode: e.target.value.toUpperCase(),
                }))
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="company-nip">NIP / VAT ID</Label>
            <Input
              id="company-nip"
              value={form.nip ?? ""}
              onChange={(e) => setForm((p) => ({ ...p, nip: e.target.value }))}
              placeholder="PL0000000000"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <Loader2 className="size-4 animate-spin mr-1.5" />
            ) : (
              <Save className="size-4 mr-1.5" />
            )}
            Save company details
          </Button>
        </div>
      </form>
    </Can>
  );
}

export function CompanySettingsSection() {
  const { data, isLoading } = useCompanySettings();
  if (isLoading || !data) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
        <Loader2 className="size-4 animate-spin" />
        Loading company details…
      </div>
    );
  }
  return <CompanySettingsForm key={JSON.stringify(data)} initial={data} />;
}
