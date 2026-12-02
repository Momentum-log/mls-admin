"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  Package,
  Mail,
  Truck,
  Lock,
  Shield,
  MapPin,
  Route,
  Warehouse,
  UsersRound,
  PackageOpen,
  Ban,
  FileText,
  ReceiptText,
  Percent,
  Coins,
  Handshake,
  MessageSquare,
  Settings,
  Tag,
  MailOpen,
  History,
  Building2,
  Globe,
  ClipboardList,
  ShieldCheck,
} from "lucide-react";
import { usePermissions } from "@/hooks/use-permissions";
import { useFulfilmentQueue } from "@/hooks/admin/use-fulfilment";
import { useVatReviews } from "@/hooks/admin/use-vat";
import { useNewContactCount } from "@/hooks/admin/use-contact-messages";

interface NavRoute {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  /** Permission required to reach this route. */
  permission?: string;
  /**
   * Restricted to the Super Admin regardless of granted permissions.
   *
   * The Security page previously guarded on a `system:security` permission
   * that does not exist in the server's catalog. It could never be granted,
   * so it always evaluated false — the right outcome by accident. This states
   * the intent instead.
   */
  superAdminOnly?: boolean;
  /** Visual emphasis for queue count badges. */
  badgeTone?: "warn" | "soft";
}

interface NavGroup {
  heading: string;
  routes: NavRoute[];
}

/**
 * Grouped navigation.
 *
 * Locked entries stay visible rather than disappearing, so staff can see what
 * exists and ask for access instead of wondering whether a feature is missing.
 */
const navGroups: NavGroup[] = [
  {
    heading: "Operations",
    routes: [
      {
        label: "Dashboard",
        icon: LayoutDashboard,
        href: "/dashboard",
        permission: "dashboard:read",
      },
      {
        label: "Shipments",
        icon: Package,
        href: "/dashboard/shipments",
        permission: "shipment:read",
      },
      {
        label: "Labels to prepare",
        icon: ClipboardList,
        href: "/dashboard/fulfilment",
        permission: "shipment:read",
        badgeTone: "warn",
      },
      {
        label: "Collections",
        icon: PackageOpen,
        href: "/dashboard/collections",
        permission: "shipment:read",
      },
      {
        label: "Multi-Leg Ops",
        icon: Warehouse,
        href: "/dashboard/multi-leg",
        permission: "shipment:read",
      },
      {
        label: "Cancellations",
        icon: Ban,
        href: "/dashboard/cancellations",
        permission: "shipment:read",
      },
      {
        label: "Address Requests",
        icon: MapPin,
        href: "/dashboard/address-requests",
        permission: "user:read",
      },
      {
        label: "Account Changes",
        icon: Building2,
        href: "/dashboard/business-upgrades",
        permission: "user:read",
      },
    ],
  },
  {
    heading: "Finance",
    routes: [
      {
        label: "Invoices",
        icon: FileText,
        href: "/dashboard/invoices",
        permission: "shipment:read",
      },
      {
        label: "Refunds",
        icon: ReceiptText,
        href: "/dashboard/refunds",
        permission: "shipment:read",
      },
      {
        label: "VAT Rules",
        icon: Percent,
        href: "/dashboard/vat-rules",
        permission: "staff:read",
      },
      {
        label: "VAT Review",
        icon: ShieldCheck,
        href: "/dashboard/vat-reviews",
        permission: "staff:read",
        badgeTone: "warn",
      },
      {
        label: "Commissions",
        icon: Coins,
        href: "/dashboard/commissions",
        permission: "staff:read",
      },
      {
        label: "Momentum Rates",
        icon: Globe,
        href: "/dashboard/momentum",
        permission: "staff:read",
      },
    ],
  },
  {
    heading: "Growth",
    routes: [
      {
        label: "Users",
        icon: Users,
        href: "/dashboard/users",
        permission: "user:read",
      },
      {
        label: "Marketing Leads",
        icon: Mail,
        href: "/dashboard/leads",
        permission: "leads:read",
      },
      {
        label: "Discount Codes",
        icon: Tag,
        href: "/dashboard/discounts",
        permission: "staff:read",
      },
      {
        label: "Partner Enquiries",
        icon: Handshake,
        href: "/dashboard/inquiries",
        permission: "inquiries:read",
      },
      {
        label: "Messages",
        icon: MessageSquare,
        href: "/dashboard/messages",
        permission: "inquiries:read",
        badgeTone: "warn",
      },
    ],
  },
  {
    heading: "Configuration",
    routes: [
      {
        label: "Carriers",
        icon: Truck,
        href: "/dashboard/carriers",
        permission: "carrier:read",
      },
      {
        label: "Hub & Routing",
        icon: Route,
        href: "/dashboard/hub",
        permission: "staff:read",
      },
      {
        label: "Settings",
        icon: Settings,
        href: "/dashboard/settings",
        permission: "dashboard:read",
      },
      {
        label: "Emails",
        icon: MailOpen,
        href: "/dashboard/emails",
        permission: "email:read",
      },
    ],
  },
  {
    heading: "System",
    routes: [
      {
        label: "Staff & Roles",
        icon: UsersRound,
        href: "/dashboard/staff",
        permission: "staff:read",
      },
      {
        label: "Activity Log",
        icon: History,
        href: "/dashboard/activity-logs",
        permission: "staff:read",
      },
      {
        label: "Security",
        icon: Shield,
        href: "/dashboard/security",
        superAdminOnly: true,
      },
    ],
  },
];

/**
 * Admin sidebar navigation — 264px light rail with solid brand-blue active
 * states, warning yellow queue badges, and RBAC locked items.
 */
export function AdminSidebar() {
  const pathname = usePathname();
  const { hasPermission, isSuperAdmin } = usePermissions();
  // Count badge for the manual fulfilment queue.
  const { data: fulfilmentQueue } = useFulfilmentQueue(
    hasPermission("shipment:read"),
  );
  // Count badge for orders whose VAT needs a person to look at it.
  const { data: vatReviews } = useVatReviews(
    "OPEN",
    hasPermission("staff:read"),
  );
  // Count badge for unread contact-form messages.
  const { data: newMessages } = useNewContactCount(
    hasPermission("inquiries:read"),
  );
  const badges: Record<string, number> = {
    "/dashboard/messages": newMessages ?? 0,
    "/dashboard/fulfilment": fulfilmentQueue?.count ?? 0,
    "/dashboard/vat-reviews": vatReviews?.openCount ?? 0,
  };

  return (
    <aside className="flex flex-col h-full w-full bg-white border-r border-border overflow-y-auto px-3 py-4 gap-3.5">
      <Link
        href="/dashboard"
        aria-label="Momentum admin home"
        className="flex items-center gap-2.5 px-2 py-1 shrink-0"
      >
        <Image
          src="/images/logo-landscape.svg"
          alt="Momentum Logistics Service"
          width={144}
          height={30}
          className="h-[30px] w-auto"
          priority
        />
        <span className="bg-foreground text-white text-[10px] leading-3 font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-md">
          Admin
        </span>
      </Link>

      <nav aria-label="Admin" className="flex flex-col gap-3.5 flex-1">
        {navGroups.map((group) => (
          <div key={group.heading} className="flex flex-col gap-0.5">
            <span className="px-2.5 pb-1 text-[11px] leading-[14px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              {group.heading}
            </span>
            {group.routes.map((route) => {
              const isAllowed = route.superAdminOnly
                ? isSuperAdmin
                : hasPermission(route.permission ?? "");
              const isActive =
                isAllowed &&
                (route.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(route.href));
              const count = badges[route.href] ?? 0;
              const lockedTooltip = route.superAdminOnly
                ? "Requires Super Administrator. Ask a Super Administrator for access."
                : `Requires ${route.permission}. Ask a Super Administrator for access.`;

              return (
                <Link
                  key={route.href}
                  href={isAllowed ? route.href : "#"}
                  aria-current={isActive ? "page" : undefined}
                  aria-disabled={!isAllowed}
                  title={isAllowed ? route.label : lockedTooltip}
                  onClick={(e) => {
                    if (!isAllowed) e.preventDefault();
                  }}
                  className={cn(
                    "flex items-center gap-2.5 h-9 px-2.5 rounded-[10px] text-sm font-semibold transition-colors",
                    !isAllowed
                      ? "text-muted-foreground opacity-65 cursor-not-allowed"
                      : isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground/80 hover:bg-muted/70 hover:text-foreground cursor-pointer",
                  )}
                >
                  <route.icon
                    className="h-[18px] w-[18px] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="flex-1 truncate">{route.label}</span>
                  {isAllowed && count > 0 && (
                    <span
                      className={cn(
                        "min-w-[22px] h-5 px-1.5 rounded-full inline-flex items-center justify-center text-[11px] leading-[14px] font-bold tabular-nums",
                        isActive
                          ? "bg-white text-primary"
                          : route.badgeTone === "warn"
                            ? "bg-brand-yellow text-foreground"
                            : "bg-muted text-foreground/80",
                      )}
                      aria-label={`${count} waiting`}
                    >
                      {count}
                    </span>
                  )}
                  {!isAllowed && (
                    <Lock
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                      aria-label="Locked"
                    />
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
