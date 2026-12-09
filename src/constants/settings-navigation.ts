import { AtSign, Bell, CalendarDays, FileUp, KanbanSquare, Palette, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import type { SettingsNavigationGroup } from "@/types/settings";

export const DEFAULT_SETTINGS_PATH = "/settings/profile";

export const SETTINGS_NAVIGATION_GROUPS: SettingsNavigationGroup[] = [
  {
    label: "Account",
    items: [
      { label: "Profile", href: "/settings/profile", Icon: UserRound },
      { label: "Notifications", href: "/settings/notifications", Icon: Bell },
    ],
  },
  {
    label: "Preferences",
    items: [{ label: "Appearance", href: "/settings/appearance", Icon: Palette }],
  },
  {
    label: "Kanban",
    items: [
      { label: "Board", href: "/settings/board", Icon: KanbanSquare },
      { label: "Import from Monday", href: "/settings/kanban-import", Icon: FileUp, permission: "portal_settings", isBeta: true },
      { label: "Weekly reports", href: "/settings/weekly-reports", Icon: CalendarDays, permission: "portal_settings" },
    ],
  },
  {
    label: "Organization",
    items: [
      { label: "Team and access", href: "/settings/team", Icon: UsersRound, permission: "people" },
      { label: "Mention groups", href: "/settings/mention-groups", Icon: AtSign, permission: "people" },
      { label: "Permissions", href: "/settings/permissions", Icon: ShieldCheck, isAdminOnly: true },
    ],
  },
];
