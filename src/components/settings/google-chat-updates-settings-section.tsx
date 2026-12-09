"use client";

import { useEffect, useState } from "react";
import { getGoogleChatUpdateFlags, setGoogleChatUpdateFlag } from "@/api/google-chat-updates";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import SettingsRow from "@/components/settings/settings-row";
import SettingsSection from "@/components/settings/settings-section";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_GOOGLE_CHAT_UPDATE_FLAGS, GOOGLE_CHAT_UPDATE_OPTIONS } from "@/constants/google-chat-updates";
import { showRequestErrorToast } from "@/lib/toast";
import type { GoogleChatUpdateFlags, GoogleChatUpdateKind } from "@/types/google-chat-updates";

/** Turns each Google Chat update on or off for the current business. Admins only; the database enforces it. */
export default function GoogleChatUpdatesSettingsSection() {
  const { currentBusiness, hasPermission } = useCurrentUser();
  const { dataMode } = useDataMode();

  // Null until the saved flags load, so a switch never shows a setting that isn't the real one.
  const [updateFlags, setUpdateFlags] = useState<GoogleChatUpdateFlags | null>(
    dataMode === "live" ? null : DEFAULT_GOOGLE_CHAT_UPDATE_FLAGS,
  );
  const [hasLoadFailed, setHasLoadFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const canManagePortalSettings = hasPermission("portal_settings");
  const businessId = currentBusiness.id;

  async function handleChangeUpdateFlag(updateKind: GoogleChatUpdateKind, isEnabled: boolean) {
    if (!updateFlags) {
      return;
    }
    const previousFlags = updateFlags;
    setUpdateFlags({ ...updateFlags, [updateKind]: isEnabled });

    if (dataMode !== "live") {
      // Mock mode: kept in this browser tab only.
      return;
    }
    setIsSaving(true);
    try {
      await setGoogleChatUpdateFlag(businessId, updateKind, isEnabled);
    } catch (saveError) {
      setUpdateFlags(previousFlags);
      showRequestErrorToast(saveError, "change this Google Chat update");
    } finally {
      setIsSaving(false);
    }
  }

  useEffect(() => {
    if (dataMode !== "live" || !canManagePortalSettings) {
      return;
    }
    let isCancelled = false;
    getGoogleChatUpdateFlags(businessId)
      .then((loadedFlags) => {
        if (!isCancelled) {
          setUpdateFlags(loadedFlags);
        }
      })
      .catch((loadError: unknown) => {
        if (!isCancelled) {
          setHasLoadFailed(true);
          showRequestErrorToast(loadError, "load the Google Chat updates");
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [businessId, dataMode, canManagePortalSettings]);

  if (!canManagePortalSettings) {
    return null;
  }

  return (
    <SettingsSection
      title="Google Chat updates"
      description={`Admins only. Choose what posts to ${currentBusiness.shortName}'s space. This applies to everyone; portal notifications, emails and the tests below don't change.`}
    >
      {updateFlags ? (
        GOOGLE_CHAT_UPDATE_OPTIONS.map((updateOption) => {
          const controlId = `settings-chat-update-${updateOption.updateKind}`;
          return (
            <SettingsRow
              key={updateOption.updateKind}
              controlId={controlId}
              label={updateOption.label}
              description={updateOption.description}
            >
              <Switch
                id={controlId}
                aria-labelledby={`${controlId}-label`}
                aria-describedby={`${controlId}-description`}
                checked={updateFlags[updateOption.updateKind]}
                disabled={isSaving}
                onCheckedChange={(isEnabled) => void handleChangeUpdateFlag(updateOption.updateKind, isEnabled)}
              />
            </SettingsRow>
          );
        })
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          {hasLoadFailed ? "The saved settings didn't load, so the switches are hidden. Reload the page to try again." : "Loading…"}
        </p>
      )}
    </SettingsSection>
  );
}
