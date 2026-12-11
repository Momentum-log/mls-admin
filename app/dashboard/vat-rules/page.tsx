"use client";

import { useVatMatrix } from "@/hooks/admin/use-vat";
import { MatrixEditor } from "@/components/vat/matrix-editor";
import { OssRatesTab } from "@/components/vat/oss-rates-tab";
import { VatSimulator } from "@/components/vat/vat-simulator";
import { VersionHistory } from "@/components/vat/version-history";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Globe, History, Loader2, Play, Table2 } from "lucide-react";

/**
 * VAT rules: which VAT code applies for each route and client type. The
 * accountant can correct a cell here without a software release; every change
 * is a new, audited version.
 */
export default function VatRulesPage() {
  const { data, isLoading } = useVatMatrix();

  return (
    <div className="space-y-5">
      {isLoading || !data ? (
        <div className="space-y-5">
          <div>
            <span className="text-[13px] font-medium text-muted-foreground">
              Finance
            </span>
            <h1 className="mt-0.5 flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-tight text-admin-ink">
              <Table2 className="size-6 text-primary" />
              VAT rules
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Which VAT code applies by route and client type. Changes are drafted, then published as a new version with a reason.
            </p>
          </div>
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="size-7 animate-spin text-primary" />
          </div>
        </div>
      ) : (
        <Tabs defaultValue="matrix" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-[13px] font-medium text-muted-foreground">
                Finance
              </span>
              <h1 className="mt-0.5 flex flex-wrap items-center gap-2.5 text-[26px] leading-8 font-bold tracking-tight text-admin-ink">
                <Table2 className="size-6 text-primary" />
                VAT rules
                <Badge variant="success" className="h-[26px] px-2.5 text-xs">
                  Live · v{data.active.version}
                </Badge>
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Which VAT code applies by route and client type. Changes are drafted, then published as a new version with a reason.
              </p>
            </div>
            <TabsList>
              <TabsTrigger value="matrix">
                <Table2 className="size-3.5" />
                Matrix
              </TabsTrigger>
              <TabsTrigger value="oss">
                <Globe className="size-3.5" />
                OSS Rates
              </TabsTrigger>
              <TabsTrigger value="history">
                <History className="size-3.5" />
                History ({data.versions.length})
              </TabsTrigger>
              <TabsTrigger value="simulator">
                <Play className="size-3.5" />
                Simulator
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="matrix" className="mt-0">
            {/* Keyed by version so a publish or revert resets the draft to the new live matrix. */}
            <MatrixEditor key={data.active.id} active={data.active.content} />
          </TabsContent>
          <TabsContent value="oss" className="mt-0">
            <OssRatesTab />
          </TabsContent>
          <TabsContent value="history" className="mt-0">
            <VersionHistory versions={data.versions} active={data.active.content} />
          </TabsContent>
          <TabsContent value="simulator" className="mt-0">
            <VatSimulator />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
