"use client";

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { getEnabledPortalFeatures, setPortalFeature } from "@/api/portal-features";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { PORTAL_FEATURE_OPTIONS } from "@/constants/portal-features";
import { MOCK_BUSINESSES } from "@/data/mock-businesses";
import { showRequestErrorToast } from "@/lib/toast";
import type {
  EnabledPortalFeature,
  PortalFeature,
  PortalFeaturesContextValue,
  PortalFeaturesStatus,
} from "@/types/portal-features";

// Mock mode starts with everything on, so the sample data shows.
const MOCK_ENABLED_FEATURES: EnabledPortalFeature[] = MOCK_BUSINESSES.flatMap((business) =>
  PORTAL_FEATURE_OPTIONS.map(({ feature }) => ({ feature, businessId: business.id })),
);

const PortalFeaturesContext = createContext<PortalFeaturesContextValue | null>(null);

/**
 * Which features are on. Every part of the portal reads them from here, so they all agree. Features
 * stay hidden until this loads. In live mode the database also blocks features that are off; mock
 * mode keeps changes in this browser tab only.
 */
export function PortalFeaturesProvider({ children }: { children: ReactNode }) {
  const { availableBusinesses, currentBusiness, currentUser } = useCurrentUser();
  const { dataMode } = useDataMode();

  const isLiveMode = dataMode === "live";

  const [enabledFeatures, setEnabledFeatures] = useState<EnabledPortalFeature[]>(
    isLiveMode ? [] : MOCK_ENABLED_FEATURES,
  );
  const [status, setStatus] = useState<PortalFeaturesStatus>(isLiveMode ? "loading" : "ready");

  const contextValue = useMemo((): PortalFeaturesContextValue => {
    function isFeatureOn(feature: PortalFeature, businessId: string): boolean {
      return enabledFeatures.some(
        (enabledFeature) => enabledFeature.feature === feature && enabledFeature.businessId === businessId,
      );
    }

    function isFeatureAvailable(feature: PortalFeature): boolean {
      if (feature === "proposals") {
        return isFeatureOn(feature, currentBusiness.id);
      }
      return availableBusinesses.some(
        (business) => currentUser.businessIds.includes(business.id) && isFeatureOn(feature, business.id),
      );
    }

    async function setFeature(feature: PortalFeature, businessId: string, isEnabled: boolean) {
      if (isLiveMode) {
        await setPortalFeature(businessId, feature, isEnabled);
      }
      setEnabledFeatures((previousFeatures) => {
        const otherFeatures = previousFeatures.filter(
          (enabledFeature) => enabledFeature.feature !== feature || enabledFeature.businessId !== businessId,
        );
        return isEnabled ? [...otherFeatures, { feature, businessId }] : otherFeatures;
      });
    }

    return { status, isFeatureOn, isFeatureAvailable, setFeature };
  }, [enabledFeatures, status, availableBusinesses, currentBusiness.id, currentUser.businessIds, isLiveMode]);

  useEffect(() => {
    if (!isLiveMode) {
      return;
    }
    let isCancelled = false;
    getEnabledPortalFeatures()
      .then((loadedFeatures) => {
        if (!isCancelled) {
          setEnabledFeatures(loadedFeatures);
          setStatus("ready");
        }
      })
      .catch((loadError: unknown) => {
        if (!isCancelled) {
          setStatus("error");
          showRequestErrorToast(
            loadError,
            "check which features are on",
            "Proposals and meetings stay hidden until this loads. Reload the page to try again.",
          );
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [isLiveMode]);

  return <PortalFeaturesContext.Provider value={contextValue}>{children}</PortalFeaturesContext.Provider>;
}

export function usePortalFeatures(): PortalFeaturesContextValue {
  const contextValue = useContext(PortalFeaturesContext);
  if (!contextValue) {
    throw new Error("usePortalFeatures must be used inside PortalFeaturesProvider.");
  }
  return contextValue;
}
