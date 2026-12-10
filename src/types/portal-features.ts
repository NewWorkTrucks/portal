import type { ReactNode } from "react";

/** Features an admin can turn on for a business. These names match kanban_feature_flags in the database. */
export type PortalFeature = "proposals" | "meetings" | "weekly-reports" | "daily-reports";

/** A feature that's turned on in one business. */
export type EnabledPortalFeature = {
  feature: PortalFeature;
  businessId: string;
};

export type PortalFeatureOption = {
  feature: PortalFeature;
  label: string;
  description: string;
};

export type PortalFeaturesStatus = "loading" | "ready" | "error";

export type PortalFeaturesContextValue = {
  status: PortalFeaturesStatus;
  isFeatureOn: (feature: PortalFeature, businessId: string) => boolean;
  /**
   * Whether the current person can use a feature now. Proposals belong to the current business.
   * Meetings span businesses, so one business with them on is enough.
   */
  isFeatureAvailable: (feature: PortalFeature) => boolean;
  /** Turns a feature on or off for everyone in a business. Admins only. Throws if the save fails. */
  setFeature: (feature: PortalFeature, businessId: string, isEnabled: boolean) => Promise<void>;
};

export type PortalFeatureGateProps = {
  feature: PortalFeature;
  /** A page explains why it's empty. Anything smaller is just hidden. */
  isPage?: boolean;
  children: ReactNode;
};
