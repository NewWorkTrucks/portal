"use client";

import { useCurrentUser } from "@/components/current-user-provider";
import { usePortalFeatures } from "@/components/portal-features-provider";
import { PORTAL_NAVIGATION_GROUPS } from "@/constants/portal-navigation";
import { useCanViewAccessLog } from "@/hooks/use-can-view-access-log";
import type { PortalNavigationGroup, PortalNavigationItem } from "@/types/portal-navigation";

/** The pages this person can open, for the sidebar and the command palette. A group with no links is left out. */
export function useNavigationGroups(): PortalNavigationGroup[] {
  const canViewAccessLog = useCanViewAccessLog();
  const { isFeatureAvailable } = usePortalFeatures();
  const { hasPermission } = useCurrentUser();

  function canOpenNavigationItem(navigationItem: PortalNavigationItem): boolean {
    if (navigationItem.feature && !isFeatureAvailable(navigationItem.feature)) {
      return false;
    }
    if (navigationItem.permission && !hasPermission(navigationItem.permission)) {
      return false;
    }
    return !navigationItem.isAccessLogViewerOnly || canViewAccessLog;
  }

  return PORTAL_NAVIGATION_GROUPS.map((navigationGroup) => ({
    ...navigationGroup,
    items: navigationGroup.items.filter(canOpenNavigationItem),
  })).filter((navigationGroup) => navigationGroup.items.length > 0);
}
