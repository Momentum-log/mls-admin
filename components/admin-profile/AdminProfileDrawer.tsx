"use client";

import { useState, type ReactNode } from "react";
import { useMe, useLogout } from "@/hooks/auth/use-auth";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  User,
  Shield,
  Activity,
  BookOpen,
  LogOut,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ProfileDetails } from "./ProfileDetails";
import { PasswordChange } from "./PasswordChange";
import { ActivityLogs } from "./ActivityLogs";
import { DocsViewer } from "./DocsViewer";

export type ProfileDrawerTab = "profile" | "security" | "activity" | "docs";

interface AdminProfileDrawerProps {
  children?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  activeTab?: ProfileDrawerTab;
  onTabChange?: (tab: ProfileDrawerTab) => void;
}

/**
 * Displayed in the drawer footer. Kept in one place so it cannot drift from
 * `package.json` the way a hardcoded string did.
 */
const APP_VERSION = "1.21.0";

function getEnvironmentPill(): {
  label: "Production" | "Staging" | "Development";
  pillClass: string;
} {
  const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").toLowerCase();
  if (
    apiUrl.includes("staging") ||
    apiUrl.includes("stage") ||
    apiUrl.includes("test")
  ) {
    return { label: "Staging", pillClass: "bg-warning-bg text-warning-fg" };
  }
  if (
    process.env.NODE_ENV === "development" ||
    apiUrl.includes("localhost") ||
    apiUrl.includes("127.0.0.1")
  ) {
    return { label: "Development", pillClass: "bg-info-bg text-info-fg" };
  }
  return { label: "Production", pillClass: "bg-success-bg text-success-fg" };
}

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
 * AdminProfileDrawer Component
 * Slide-out sheet (440px) matching ProfileDrawer.dc.html with Profile,
 * Security, Activity, and Staff Guide (Docs) tabs, Sign out action, and
 * version/environment footer.
 */
export function AdminProfileDrawer({
  children,
  open,
  onOpenChange,
  activeTab,
  onTabChange,
}: AdminProfileDrawerProps) {
  const { data: user } = useMe();
  const { mutate: logout, isPending: isLoggingOut } = useLogout();
  const [internalTab, setInternalTab] = useState<ProfileDrawerTab>("profile");

  const currentTab = activeTab ?? internalTab;
  const handleTabChange = (next: string) => {
    const tab = next as ProfileDrawerTab;
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  const env = getEnvironmentPill();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {children ? <SheetTrigger asChild>{children}</SheetTrigger> : null}
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full sm:max-w-[440px] p-0 flex flex-col gap-0 bg-white border-l border-border shadow-2xl"
      >
        <SheetHeader className="px-[22px] py-[18px] border-b border-border/60 bg-white text-left">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="h-12 w-12 rounded-full shrink-0">
                <AvatarImage src={user?.avatarUrl} alt={user?.name} />
                <AvatarFallback className="rounded-full bg-primary text-primary-foreground text-base font-bold">
                  {getInitials(user?.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex flex-col gap-1">
                <SheetTitle className="text-lg leading-6 font-bold text-foreground truncate">
                  {user?.name || "Admin Profile"}
                </SheetTitle>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="truncate max-w-[180px]">{user?.email}</span>
                  {user?.role && (
                    <>
                      <span aria-hidden="true">&middot;</span>
                      <span className="inline-flex items-center h-[22px] px-2 rounded-full bg-info-bg text-info-fg text-[11px] font-bold">
                        {user.role}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <SheetClose asChild>
              <button
                type="button"
                aria-label="Close profile drawer"
                className="h-[34px] w-[34px] inline-flex items-center justify-center rounded-[10px] border border-border bg-white text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors shrink-0"
              >
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </SheetClose>
          </div>
        </SheetHeader>

        <Tabs
          value={currentTab}
          onValueChange={handleTabChange}
          className="flex-1 flex flex-col min-h-0"
        >
          <div className="px-[22px] pt-3 shrink-0">
            <TabsList className="grid w-full grid-cols-4 h-auto p-1 rounded-xl bg-muted">
              <TabsTrigger
                value="profile"
                className="h-[34px] rounded-[9px] gap-1.5 text-[13px] font-semibold text-foreground/75 data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-xs"
              >
                <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Profile</span>
              </TabsTrigger>
              <TabsTrigger
                value="security"
                className="h-[34px] rounded-[9px] gap-1.5 text-[13px] font-semibold text-foreground/75 data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-xs"
              >
                <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Security</span>
              </TabsTrigger>
              <TabsTrigger
                value="activity"
                className="h-[34px] rounded-[9px] gap-1.5 text-[13px] font-semibold text-foreground/75 data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-xs"
              >
                <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Activity</span>
              </TabsTrigger>
              <TabsTrigger
                value="docs"
                className="h-[34px] rounded-[9px] gap-1.5 text-[13px] font-semibold text-foreground/75 data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-xs"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Docs</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 overflow-y-auto px-[22px] py-5 flex flex-col gap-4">
            <TabsContent value="profile" className="mt-0 outline-none">
              <ProfileDetails />
            </TabsContent>

            <TabsContent value="security" className="mt-0 outline-none">
              <PasswordChange />
            </TabsContent>

            <TabsContent value="activity" className="mt-0 outline-none">
              <ActivityLogs />
            </TabsContent>

            <TabsContent value="docs" className="mt-0 outline-none">
              <DocsViewer />
            </TabsContent>

            <hr className="border-0 border-t border-border my-1" />

            <div className="flex flex-col gap-2">
              {currentTab !== "docs" && (
                <button
                  type="button"
                  onClick={() => handleTabChange("docs")}
                  className="inline-flex items-center justify-start gap-2 h-10 px-3.5 rounded-xl text-sm font-bold text-foreground/80 hover:bg-muted/70 hover:text-foreground transition-colors"
                >
                  <BookOpen
                    className="h-[18px] w-[18px] shrink-0"
                    aria-hidden="true"
                  />
                  Staff guide and system documentation
                </button>
              )}

              <button
                type="button"
                disabled={isLoggingOut}
                onClick={() => logout()}
                className="inline-flex items-center justify-start gap-2 h-10 px-3.5 rounded-xl border border-danger-border bg-card text-sm font-bold text-danger-fg hover:bg-danger-bg transition-colors disabled:opacity-50"
              >
                <LogOut
                  className="h-[18px] w-[18px] shrink-0"
                  aria-hidden="true"
                />
                {isLoggingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </div>
        </Tabs>

        <div className="px-[22px] py-3.5 border-t border-border/60 bg-muted/40 flex items-center justify-between gap-2 shrink-0">
          <span className="text-xs font-mono text-muted-foreground">
            Momentum Logistics &middot; v{APP_VERSION}
          </span>
          <span
            className={cn(
              "inline-flex items-center h-[22px] px-2.5 rounded-full text-[11px] leading-[14px] font-bold whitespace-nowrap",
              env.pillClass,
            )}
          >
            {env.label}
          </span>
        </div>
      </SheetContent>
    </Sheet>
  );
}
