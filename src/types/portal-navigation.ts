import type { LucideIcon } from "lucide-react";
import type { PortalFeature } from "@/types/portal-features";
import type { PermissionKey } from "@/types/permissions";

export type PortalNavigationItem = {
  label: string;
  href: string;
  Icon: LucideIcon;
  /** Hides the link while this feature is off. */
  feature?: PortalFeature;
  /** Shows the link only to people with this permission in the current business. */
  permission?: PermissionKey;
  /** Shows the link only to people on the access log viewer list (US-9.3). */
  isAccessLogViewerOnly?: boolean;
};

export type PortalNavigationGroup = {
  label: string;
  items: PortalNavigationItem[];
};

export type PortalNavigationLinksProps = {
  /** Icons only, with the label kept for screen readers and shown on hover. */
  isCollapsed?: boolean;
  /** Called after a link is picked, so a drawer can close itself. */
  onSelectLink?: () => void;
};
