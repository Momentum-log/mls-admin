"use client";

import { Fragment, useState } from "react";
import { useRevertVatMatrix, useVatMatrixVersion } from "@/hooks/admin/use-vat";
import { Can } from "@/components/auth/can";
import { ReasonDialog } from "@/components/admin/reason-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/utils/format-date";
import type { VatMatrixContent, VatMatrixVersionSummary } from "@/types/vat";
import { Eye, History } from "lucide-react";
import { diffMatrix } from "./matrix-diff";

/** What this old version differs in compared with the live matrix. */
function VersionDiff({ id, active }: { id: string; active: VatMatrixContent }) {
  const { data, isLoading } = useVatMatrixVersion(id);
  if (isLoading || !data) {
    return <p className="text-xs text-muted-foreground">Loading…</p>;
  }
  const lines = diffMatrix(data, active);
  if (lines.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Identical to the live matrix.
      </p>
    );
  }
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold text-admin-ink">
        Changed since this version (this version → live):
      </p>
      <ul className="list-disc space-y-0.5 pl-5 text-xs text-admin-strong">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Every version ever published, newest first. Versions are never edited; a
 * revert publishes the old content as a new version, so the audit trail stays
 * complete and every order still points at the table it was taxed under.
 */
export function VersionHistory({
  versions,
  active,
}: {
  versions: VatMatrixVersionSummary[];
  active: VatMatrixContent;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [reverting, setReverting] = useState<VatMatrixVersionSummary | null>(null);
  const { mutate: revert, isPending } = useRevertVatMatrix();

  return (
    <div className="space-y-3">
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Version</TableHead>
              <TableHead>Published</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {versions.map((v) => (
              <Fragment key={v.id}>
                <TableRow data-state={v.isActive ? "selected" : undefined}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-admin-ink">
                        v{v.version}
                      </span>
                      {v.isActive && <Badge variant="success">Live</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDateTime(v.createdAt)}
                  </TableCell>
                  <TableCell className="max-w-[420px] whitespace-normal text-admin-ink">
                    {v.reason}
                  </TableCell>
                  <TableCell className="text-right">
                    {v.isActive ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          aria-expanded={open === v.id}
                          onClick={() => setOpen(open === v.id ? null : v.id)}
                        >
                          <Eye className="size-3.5" />
                          {open === v.id ? "Hide diff" : "Compare with live"}
                        </Button>
                        <Can do="staff:write" fallback="disable">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setReverting(v)}
                          >
                            <History className="size-3.5" />
                            Revert
                          </Button>
                        </Can>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
                {open === v.id && (
                  <TableRow className="bg-background hover:bg-background">
                    <TableCell colSpan={4} className="py-3 whitespace-normal">
                      <VersionDiff id={v.id} active={active} />
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </Card>

      <ReasonDialog
        open={reverting !== null}
        onOpenChange={(next) => !next && setReverting(null)}
        title={`Revert to version ${reverting?.version ?? ""}`}
        description="The old cells and wording go live as a new version. Orders already placed are not changed."
        label="Why revert"
        required
        visibility="internal"
        confirmLabel={isPending ? "Reverting…" : "Revert"}
        isLoading={isPending}
        onConfirm={(reason) =>
          reverting &&
          revert({ id: reverting.id, reason }, { onSuccess: () => setReverting(null) })
        }
      />
    </div>
  );
}
