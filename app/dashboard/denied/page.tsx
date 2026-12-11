"use client";

import Link from "next/link";
import { LayoutDashboard, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/auth/use-auth";

/**
 * Access Denied screen for unauthorized navigation.
 * Matches AccessDenied.dc.html using semantic tokens only.
 */
export default function AccessDeniedPage() {
  const { data: user } = useMe();

  return (
    <div className="flex items-start justify-center pt-12 md:pt-20">
      <section
        aria-labelledby="access-denied-heading"
        className="w-full max-w-[560px] rounded-[var(--a-radius)] border border-border bg-card p-8 md:p-9 flex flex-col items-start gap-4"
      >
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] bg-muted text-admin-strong">
          <Lock className="h-[22px] w-[22px]" aria-hidden="true" />
        </span>

        <h1
          id="access-denied-heading"
          className="text-2xl font-bold tracking-tight text-admin-ink"
        >
          You don&apos;t have access to this page
        </h1>

        <p className="text-sm leading-relaxed text-muted-foreground">
          Your account doesn&apos;t include the permission required to open this
          section.
          {user?.role ? (
            <>
              {" "}
              Your current role is{" "}
              <strong className="font-semibold text-admin-ink">
                {user.role}
              </strong>
              .
            </>
          ) : null}
        </p>

        <div className="grid grid-cols-[auto_1fr] gap-x-4 text-sm">
          <span className="font-semibold text-admin-strong">Ask</span>
          <span className="text-muted-foreground">
            A Super Administrator can add the required permission to your role
            in Staff &amp; Roles.
          </span>
        </div>

        <div className="pt-2">
          <Button asChild>
            <Link href="/dashboard">
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Go to dashboard
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
