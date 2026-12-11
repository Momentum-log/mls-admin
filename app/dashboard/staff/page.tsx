"use client";

import { Shield, Users, KeyRound } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StaffTable from "./staff-table";
import RolesTable from "./roles-table";

export default function StaffPage() {
  return (
    <Tabs defaultValue="staff" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[13px] leading-[18px] font-medium text-admin-muted">
            System
          </span>
          <h1 className="mt-0.5 flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-[-0.02em] text-admin-ink">
            <Shield className="size-[22px] text-brand-blue" />
            Staff and roles
          </h1>
          <p className="mt-1 text-sm text-admin-muted">
            Who can sign in to the console, and what each role may do.
          </p>
        </div>

        <TabsList>
          <TabsTrigger value="staff">
            <Users className="size-3.5" />
            Staff members
          </TabsTrigger>
          <TabsTrigger value="roles">
            <KeyRound className="size-3.5" />
            Role management
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="staff" className="mt-0">
        <StaffTable />
      </TabsContent>
      <TabsContent value="roles" className="mt-0">
        <RolesTable />
      </TabsContent>
    </Tabs>
  );
}
