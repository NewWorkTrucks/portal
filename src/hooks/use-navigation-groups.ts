"use client";

import { usePortalFeatures } from "@/components/portal-features-provider";
import { PORTAL_NAVIGATION_GROUPS, PORTAL_VIEWER_NAVIGATION_GROUP } from "@/constants/portal-navigation";
import { useCanViewAccessLog } from "@/hooks/use-can-view-access-log";
import type { PortalNavigationGroup } from "@/types/portal-navigation";

/** The pages this person can open, for the sidebar and the command palette. */
export function useNavigationGroups(): PortalNavigationGroup[] {
  const canViewAccessLog = useCanViewAccessLog();
  const { isFeatureAvailable } = usePortalFeatures();

  const allGroups = canViewAccessLog
    ? [...PORTAL_NAVIGATION_GROUPS, PORTAL_VIEWER_NAVIGATION_GROUP]
    : PORTAL_NAVIGATION_GROUPS;
  return allGroups.map((navigationGroup) => ({
    ...navigationGroup,
    items: navigationGroup.items.filter(
      (navigationItem) => !navigationItem.feature || isFeatureAvailable(navigationItem.feature),
    ),
  }));
}
