"use client";

import { useState } from "react";
import { useMe, useLogout } from "@/hooks/auth/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Menu,
  LogOut,
  Shield,
  User,
  BookOpen,
  ChevronDown,
  Globe,
  Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminSidebar } from "./admin-sidebar";
import {
  AdminProfileDrawer,
  type ProfileDrawerTab,
} from "./admin-profile/AdminProfileDrawer";

interface EnvironmentInfo {
  label: "Production" | "Staging" | "Development";
  pillClass: string;
}

/**
 * Derive the current environment label from NEXT_PUBLIC_API_URL / NODE_ENV
 * so SSR and client render identically without hydration mismatches.
 */
export function getEnvironmentInfo(): EnvironmentInfo {
  const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").toLowerCase();
  if (
    apiUrl.includes("staging") ||
    apiUrl.includes("stage") ||
    apiUrl.includes("test")
  ) {
    return {
      label: "Staging",
      pillClass: "bg-warning-bg text-warning-fg",
    };
  }
  if (
    process.env.NODE_ENV === "development" ||
    apiUrl.includes("localhost") ||
    apiUrl.includes("127.0.0.1")
  ) {
    return {
      label: "Development",
      pillClass: "bg-info-bg text-info-fg",
    };
  }
  return {
    label: "Production",
    pillClass: "bg-success-bg text-success-fg",
  };
}

/** Generate initials from the user's name (e.g., "Super Administrator" -> "SA"). */
function getInitials(name?: string): string {
  if (!name) return "A";
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/**
 * Admin topbar (64px white bar) with mobile sidebar drawer, environment pill,
 * documentation shortcut, and staff profile trigger.
 */
export function AdminTopbar() {
  const { data: user } = useMe();
  const { mutate: logout } = useLogout();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<ProfileDrawerTab>("profile");
  const env = getEnvironmentInfo();

  const openDrawerOn = (tab: ProfileDrawerTab) => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  return (
    <header className="sticky top-0 z-20 flex items-center h-16 px-4 md:px-6 gap-3 md:gap-4 bg-white border-b border-border">
      <div className="md:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Open navigation menu"
              className="h-[34px] w-[34px] inline-flex items-center justify-center rounded-[10px] border border-border bg-white text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="p-0 w-[264px] bg-white border-r border-border"
          >
            <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
            <AdminSidebar />
          </SheetContent>
        </Sheet>
      </div>

      <div className="flex-1" />

      <span
        title="Environment"
        className={cn(
          "inline-flex items-center gap-1.5 h-[22px] px-2.5 rounded-full text-[11px] leading-[14px] font-bold whitespace-nowrap",
          env.pillClass,
        )}
      >
        <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {env.label}
      </span>

      <button
        type="button"
        onClick={() => openDrawerOn("docs")}
        aria-label="Documentation"
        title="Documentation"
        className="h-[34px] w-[34px] inline-flex items-center justify-center rounded-[10px] border border-border bg-white text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors shrink-0"
      >
        <BookOpen className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Open your profile menu"
            className="flex items-center gap-2.5 h-11 pl-1 pr-2 rounded-xl text-foreground hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Avatar className="h-9 w-9 rounded-[10px] shrink-0">
              <AvatarImage src={user?.avatarUrl} alt={user?.name} />
              <AvatarFallback className="rounded-[10px] bg-primary text-primary-foreground text-[13px] font-bold">
                {getInitials(user?.name)}
              </AvatarFallback>
            </Avatar>
            <span className="hidden sm:flex flex-col text-left leading-4">
              <strong className="text-[13px] font-bold text-foreground truncate max-w-[160px]">
                {user?.name || "Admin"}
              </strong>
              <span className="text-xs font-medium text-muted-foreground truncate max-w-[160px]">
                {user?.role || "Staff"}
              </span>
            </span>
            <ChevronDown
              className="h-3.5 w-3.5 text-muted-foreground shrink-0"
              aria-hidden="true"
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64 rounded-xl" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col gap-1.5 py-0.5">
              <p className="text-sm font-bold leading-none text-foreground">
                {user?.name}
              </p>
              <p className="text-xs leading-none text-muted-foreground truncate">
                {user?.email}
              </p>
              {user?.role && (
                <div className="pt-1">
                  <span className="inline-flex items-center gap-1 h-[22px] px-2 rounded-full bg-info-bg text-info-fg text-[11px] font-bold">
                    <Shield className="h-3 w-3" aria-hidden="true" />
                    {user.role}
                  </span>
                </div>
              )}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />

          <DropdownMenuItem
            onSelect={() => openDrawerOn("profile")}
            className="cursor-pointer font-medium"
          >
            <User className="mr-2 h-4 w-4 text-muted-foreground" />
            My Profile
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => openDrawerOn("security")}
            className="cursor-pointer font-medium"
          >
            <Shield className="mr-2 h-4 w-4 text-muted-foreground" />
            Security
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => openDrawerOn("activity")}
            className="cursor-pointer font-medium"
          >
            <Activity className="mr-2 h-4 w-4 text-muted-foreground" />
            My Activity
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => openDrawerOn("docs")}
            className="cursor-pointer font-medium"
          >
            <BookOpen className="mr-2 h-4 w-4 text-muted-foreground" />
            Staff Guide
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={() => logout()}
            className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer font-medium"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AdminProfileDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
      />
    </header>
  );
}
