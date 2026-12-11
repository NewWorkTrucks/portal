import { CalendarCheck, CalendarDays, KanbanSquare, LayoutDashboard, Lightbulb, ScrollText } from "lucide-react";
import type { PortalNavigationGroup } from "@/types/portal-navigation";

export const PORTAL_SIDEBAR_COLLAPSED_STORAGE_KEY = "ffl-portal-sidebar-collapsed";

export const PORTAL_NAVIGATION_GROUPS: PortalNavigationGroup[] = [
  {
    label: "Workspace",
    items: [
      { label: "Dashboard", href: "/dashboard", Icon: LayoutDashboard },
      { label: "Kanban", href: "/kanban", Icon: KanbanSquare },
      { label: "Proposals", href: "/proposals", Icon: Lightbulb, feature: "proposals" },
      { label: "Meetings", href: "/meetings", Icon: CalendarCheck, feature: "meetings" },
    ],
  },
  {
    label: "Admin",
    items: [
      { label: "Access log", href: "/access-log", Icon: ScrollText, isAccessLogViewerOnly: true },
      { label: "Reports", href: "/reports", Icon: CalendarDays, permission: "portal_settings" },
    ],
  },
];
