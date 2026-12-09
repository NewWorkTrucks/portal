import type { LucideIcon } from "lucide-react";
import type { PermissionKey } from "@/types/permissions";

export type SettingsNavigationItem = {
  label: string;
  href: string;
  Icon: LucideIcon;
  /** Admins only, whatever permissions they hold. */
  isAdminOnly?: boolean;
  /** Shown to people who hold this permission in the current business (admins hold all). */
  permission?: PermissionKey;
  isBeta?: boolean;
};

export type SettingsNavigationGroup = {
  label: string;
  items: SettingsNavigationItem[];
};
