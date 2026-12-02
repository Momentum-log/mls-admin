"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/utils/format-date";
import { Activity, History, Info, Mail } from "lucide-react";

export interface SessionSentEmail {
  id: string;
  sentAt: string;
  subject: string;
  recipient: string;
  senderName: string;
  isTest?: boolean;
}

export function EmailHistoryTab({
  sessionSends,
}: {
  sessionSends: SessionSentEmail[];
}) {
  return (
    <div className="space-y-4">
      <div className="mls-note mls-note-info">
        <Info className="h-4 w-4" />
        <span>
          <strong>Campaign history backend is next.</strong> Persistent bulk
          send progress, bounce breakdowns, and retry queues will appear here
          once{" "}
          <code className="font-mono font-semibold">
            GET /admin/emails/campaigns
          </code>{" "}
          is live on the server. Single-recipient emails sent in this session
          are listed below.
        </span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <History className="h-[18px] w-[18px] text-brand-blue" />
            Sent history
          </CardTitle>
          <CardAction>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/activity-logs">
                <Activity className="h-3.5 w-3.5" />
                Also in Activity log
              </Link>
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sent</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Recipient</TableHead>
                <TableHead numeric>Count</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>Sender</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessionSends.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-44 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Mail className="h-9 w-9 opacity-25" />
                      <p className="text-sm font-semibold text-admin-strong">
                        No emails sent in this session yet
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        Send a single-recipient email or test message from the
                        composer to see it logged here.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                sessionSends.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(entry.sentAt)}
                    </TableCell>
                    <TableCell className="font-semibold text-admin-ink">
                      {entry.subject}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {entry.recipient}
                    </TableCell>
                    <TableCell numeric className="font-semibold">
                      1
                    </TableCell>
                    <TableCell>
                      <Badge variant={entry.isTest ? "info" : "success"}>
                        {entry.isTest ? "Test sent" : "Sent"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-admin-subtle">
                      {entry.senderName}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
