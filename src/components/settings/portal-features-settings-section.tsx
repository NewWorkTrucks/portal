"use client";

import { useState } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import { usePortalFeatures } from "@/components/portal-features-provider";
import SettingsRow from "@/components/settings/settings-row";
import SettingsSection from "@/components/settings/settings-section";
import { Switch } from "@/components/ui/switch";
import { PORTAL_FEATURE_OPTIONS } from "@/constants/portal-features";
import { showRequestErrorToast } from "@/lib/toast";
import type { PortalFeature } from "@/types/portal-features";

/** Turns proposals and meetings on or off for the current business. Admins only; the database enforces it. */
export default function PortalFeaturesSettingsSection() {
  const { currentBusiness, hasPermission } = useCurrentUser();
  const { status, isFeatureOn, setFeature } = usePortalFeatures();

  const [isSaving, setIsSaving] = useState(false);

  async function handleChangeFeature(feature: PortalFeature, isEnabled: boolean) {
    setIsSaving(true);
    try {
      await setFeature(feature, currentBusiness.id, isEnabled);
    } catch (saveError) {
      showRequestErrorToast(saveError, "change this feature");
    } finally {
      setIsSaving(false);
    }
  }

  if (!hasPermission("portal_settings")) {
    return null;
  }

  return (
    <SettingsSection
      title="Portal features"
      description={`Admins only. Choose which features are on for everyone in ${currentBusiness.shortName}. Other people see a change after they reload. Turning a feature off hides it but doesn't delete anything.`}
    >
      {status === "ready" ? (
        PORTAL_FEATURE_OPTIONS.map((featureOption) => {
          const controlId = `settings-portal-feature-${featureOption.feature}`;
          return (
            <SettingsRow
              key={featureOption.feature}
              controlId={controlId}
              label={featureOption.label}
              description={featureOption.description}
            >
              <Switch
                id={controlId}
                aria-labelledby={`${controlId}-label`}
                aria-describedby={`${controlId}-description`}
                checked={isFeatureOn(featureOption.feature, currentBusiness.id)}
                disabled={isSaving}
                onCheckedChange={(isEnabled) => void handleChangeFeature(featureOption.feature, isEnabled)}
              />
            </SettingsRow>
          );
        })
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          {status === "error"
            ? "The saved settings didn't load, so the switches are hidden. Reload the page to try again."
            : "Loading…"}
        </p>
      )}
    </SettingsSection>
  );
}
