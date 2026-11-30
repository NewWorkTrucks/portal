"use client";

import { useEffect, useState } from "react";
import { getBusinessIdsWithFeature, setBoardFeature } from "@/api/board-features";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import SettingsRow from "@/components/settings/settings-row";
import SettingsSection from "@/components/settings/settings-section";
import { Switch } from "@/components/ui/switch";
import { showRequestErrorToast } from "@/lib/toast";

const START_CLOCK_CONTROL_ID = "settings-feature-not-started-clock";

/** Turns board features on or off for the current business. Admins only; the database enforces it. */
export default function BoardFeaturesSettingsSection() {
  const { currentUser, currentBusiness } = useCurrentUser();
  const { dataMode } = useDataMode();

  // Null until the saved flag loads, so the switch never shows a setting that isn't the real one.
  // The sample board always has the clock on.
  const [isStartClockOn, setIsStartClockOn] = useState<boolean | null>(dataMode === "live" ? null : true);
  const [hasLoadFailed, setHasLoadFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const isAdmin = currentUser.role === "admin";
  const businessId = currentBusiness.id;

  async function handleChangeStartClock(isEnabled: boolean) {
    setIsStartClockOn(isEnabled);

    if (dataMode !== "live") {
      // Mock mode: kept in this browser tab only.
      return;
    }
    setIsSaving(true);
    try {
      await setBoardFeature(businessId, "not-started-clock", isEnabled);
    } catch (saveError) {
      setIsStartClockOn(!isEnabled);
      showRequestErrorToast(saveError, "change this board feature");
    } finally {
      setIsSaving(false);
    }
  }

  useEffect(() => {
    if (dataMode !== "live" || !isAdmin) {
      return;
    }
    let isCancelled = false;
    getBusinessIdsWithFeature("not-started-clock", [businessId])
      .then((enabledBusinessIds) => {
        if (!isCancelled) {
          setIsStartClockOn(enabledBusinessIds.includes(businessId));
        }
      })
      .catch((loadError: unknown) => {
        if (!isCancelled) {
          setHasLoadFailed(true);
          showRequestErrorToast(loadError, "load the board features");
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [businessId, dataMode, isAdmin]);

  if (!isAdmin) {
    return null;
  }

  return (
    <SettingsSection
      title="Board features"
      description={`Admins only. Turns features on for everyone in ${currentBusiness.shortName}.`}
    >
      {isStartClockOn === null ? (
        <p role="status" className="text-sm text-muted-foreground">
          {hasLoadFailed ? "The saved setting didn't load, so the switch is hidden. Reload the page to try again." : "Loading…"}
        </p>
      ) : (
        <SettingsRow
          controlId={START_CLOCK_CONTROL_ID}
          label="Not Started clock"
          description="Flags cards not started within 2 working hours (8 AM to 5 PM US Central, weekdays), tells the owner and whoever assigned it, and lets heads plan cards with a start date. Cards already in Not Started get their 2 hours from when you turn this on."
        >
          <Switch
            id={START_CLOCK_CONTROL_ID}
            aria-labelledby={`${START_CLOCK_CONTROL_ID}-label`}
            aria-describedby={`${START_CLOCK_CONTROL_ID}-description`}
            checked={isStartClockOn}
            disabled={isSaving}
            onCheckedChange={(isEnabled) => void handleChangeStartClock(isEnabled)}
          />
        </SettingsRow>
      )}
    </SettingsSection>
  );
}
