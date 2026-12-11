"use client";

import { usePermissions } from "@/hooks/use-permissions";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  LayoutDashboard,
  Users,
  Package,
  Truck,
  Mail,
  Shield,
  Settings,
  BookOpen,
} from "lucide-react";

/**
 * DocsViewer Component
 * Renders a permission-aware guide for the admin dashboard.
 * Each section is only visible if the user has the relevant permissions.
 */
export function DocsViewer() {
  const { hasAnyPermission } = usePermissions();

  const sections = [
    {
      id: "dashboard",
      title: "Dashboard Overview",
      icon: LayoutDashboard,
      permissions: ["dashboard:read", "dashboard:write"],
      content: (
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>
            The <strong>Dashboard</strong> is your primary operational hub. When
            you log in, you will be presented with high-level metrics related to
            the logistics system.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Key Statistics:</strong> Quickly view active shipments,
              successful deliveries, pending estimates, and newly captured
              marketing leads.
            </li>
            <li>
              <strong>Recent Activity:</strong> A feed of recent significant
              actions affecting shipments and user accounts.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: "users",
      title: "Managing Users",
      icon: Users,
      permissions: ["user:read", "user:write"],
      content: (
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>
            The <strong>Users</strong> tab provides a comprehensive list of all
            registered end-users in the system.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Viewing Users:</strong> The user table lists registered
              accounts, their statuses, and contact details. Clicking a user row
              will display their complete profile and shipment history.
            </li>
            <li>
              <strong>Editing Users:</strong> If you have the appropriate
              access, you can edit user profiles, suspend access for bad actors,
              or issue system warnings.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: "shipments",
      title: "Managing Shipments",
      icon: Package,
      permissions: ["shipment:read", "shipment:write"],
      content: (
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>
            The <strong>Shipments</strong> tab is the core operational feature
            of MLS.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Viewing Shipments:</strong> Explore the complete lifecycle
              of all packages. You can filter by status (e.g., Pending, In
              Transit, Delivered, Cancelled).
            </li>
            <li>
              <strong>Editing Shipments:</strong> Administrators can manually
              override shipment statuses, modify customs details, or process
              refunds.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: "carriers",
      title: "Managing Carriers",
      icon: Truck,
      permissions: ["carrier:read", "carrier:write"],
      content: (
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>
            The <strong>Carriers</strong> section dictates how the system
            interfaces with delivery partners (e.g., FedEx, DHL).
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Carrier Configurations:</strong> View API integrations,
              tracking settings, and base URL configurations.
            </li>
            <li>
              <strong>Commissions &amp; Rates:</strong> Configure the percentage
              commission MLS charges. Enter whole numbers (e.g., 10 for 10%).
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: "marketing",
      title: "Marketing & Leads",
      icon: Mail,
      permissions: ["leads:read", "leads:write"],
      content: (
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>
            Users who request quotes but do not immediately convert are stored
            as <strong>Leads</strong>.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Lead Management:</strong> View captured shipping estimate
              leads and their contact information.
            </li>
            <li>
              <strong>Conversion:</strong> Once a shipment is eventually created
              for that lead, they are marked as &apos;converted&apos;.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: "emails",
      title: "Emails & Settings",
      icon: Settings,
      permissions: ["email:read", "email:write"],
      content: (
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>Manage the system email templates and integration settings.</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Email Templates:</strong> View and modify templates for
              Welcome Emails, Shipment Updates, etc.
            </li>
            <li>
              <strong>Integration:</strong> The system utilizes Brevo/SMTP for
              delivery.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: "rbac",
      title: "Staff Administration & RBAC",
      icon: Shield,
      permissions: ["staff:read", "staff:write"],
      content: (
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>
            Our system operates on granular{" "}
            <strong>Role-Based Access Control (RBAC)</strong>. Security is
            defined by roles constructed from individual permissions.
          </p>

          <div className="bg-muted/40 border border-border p-3 rounded-xl space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
              How to Create a New Role
            </h4>
            <ol className="list-decimal pl-5 space-y-1">
              <li>
                Navigate to <strong>Staff &amp; Roles</strong>.
              </li>
              <li>
                Click <strong>Create Role</strong>.
              </li>
              <li>Provide a Name and Description.</li>
              <li>Select the exact permissions needed from the checkboxes.</li>
              <li>
                Click <strong>Save</strong>.
              </li>
            </ol>
          </div>

          <div className="bg-muted/40 border border-border p-3 rounded-xl space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" aria-hidden="true" />
              Managing Staff Leaders
            </h4>
            <ol className="list-decimal pl-5 space-y-1">
              <li>
                Navigate to the <strong>Staff</strong> directory.
              </li>
              <li>
                Click <strong>Add Staff</strong>.
              </li>
              <li>
                Input details and assign a <strong>Role</strong>.
              </li>
              <li>Optionally notify the user via email.</li>
            </ol>
          </div>
        </div>
      ),
    },
  ];

  const visibleSections = sections.filter((section) =>
    hasAnyPermission(section.permissions),
  );

  if (visibleSections.length === 0) {
    return (
      <div className="py-8 text-center rounded-xl border border-border bg-muted/30">
        <p className="text-sm text-muted-foreground">
          You don&apos;t have permission to view any guides.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <BookOpen className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
        <h3 className="font-bold text-sm text-foreground">
          Staff Guide &amp; System Documentation
        </h3>
      </div>

      <Accordion
        type="single"
        collapsible
        className="w-full flex flex-col gap-2"
      >
        {visibleSections.map((section) => (
          <AccordionItem
            key={section.id}
            value={section.id}
            className="rounded-xl border border-border bg-white px-3 last:border-b"
          >
            <AccordionTrigger className="hover:no-underline py-3 group">
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <section.icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="font-semibold text-sm text-foreground">
                  {section.title}
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-1 pb-3.5 px-1">
              {section.content}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
