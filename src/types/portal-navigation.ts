import type { LucideIcon } from "lucide-react";
import type { PortalFeature } from "@/types/portal-features";

export type PortalNavigationItem = {
  label: string;
  href: string;
  Icon: LucideIcon;
  /** Hides the link while this feature is off. */
  feature?: PortalFeature;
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
