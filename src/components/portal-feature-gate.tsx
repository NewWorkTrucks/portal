"use client";

import { useCurrentUser } from "@/components/current-user-provider";
import { usePortalFeatures } from "@/components/portal-features-provider";
import { PORTAL_FEATURE_OPTIONS } from "@/constants/portal-features";
import type { PortalFeatureGateProps } from "@/types/portal-features";

/**
 * Shows its children only while a feature is on, so nothing inside loads while it's off. This only
 * decides what's shown; the database is what blocks a feature that's off.
 */
export default function PortalFeatureGate({ feature, isPage = false, children }: PortalFeatureGateProps) {
  const { currentBusiness, hasPermission } = useCurrentUser();
  const { status, isFeatureAvailable } = usePortalFeatures();

  if (status === "ready" && isFeatureAvailable(feature)) {
    return children;
  }
  if (!isPage) {
    return null;
  }

  const featureLabel = PORTAL_FEATURE_OPTIONS.find((featureOption) => featureOption.feature === feature)?.label;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 sm:px-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">{featureLabel}</h1>
      <p role="status" className="text-sm text-muted-foreground">
        {status === "loading" && "Loading…"}
        {status === "error" && "The portal couldn't check whether this is on. Reload the page to try again."}
        {status === "ready" &&
          (hasPermission("portal_settings")
            ? `This is off for ${currentBusiness.shortName}. To turn it on, go to Settings, then Board, then Portal features.`
            : `This is off for ${currentBusiness.shortName}. Ask an admin if you need it.`)}
      </p>
    </main>
  );
}
