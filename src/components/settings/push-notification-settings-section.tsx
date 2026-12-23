"use client";

import { Send } from "lucide-react";
import SettingsRow from "@/components/settings/settings-row";
import SettingsSection from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { getDesktopBridge } from "@/lib/desktop-app";
import type { PushStatus } from "@/types/push-notifications";

const SWITCH_ID = "settings-push";
const MAC_APP_DESCRIPTION =
  "The Mac app shows these itself. Turn them on or off with Notifications in the FFL Portal menu at the top of your screen.";
const STATUS_DESCRIPTIONS: Record<PushStatus, string> = {
  loading: "Checking this browser…",
  unsupported: "This browser can't show them. Use Chrome, Edge, Firefox or Safari on a computer.",
  unavailable: "Not set up yet. Ask an admin to finish setting up push notifications.",
  blocked: "Your browser is blocking these. Allow notifications for this site in the browser's site settings, then reload.",
  off: "Turn on to get desktop notifications while the portal is closed.",
  on: "You get the same notifications as the bell, even with the portal closed. Notes are never shown.",
};

/** Desktop notifications for this browser. What gets sent follows the choices under Notifications. */
export default function PushNotificationSettingsSection() {
  const { pushStatus, isBusy, turnOn, turnOff, sendTest } = usePushNotifications();

  // The status is still loading on the server, so the bridge is only read in the browser.
  const isMacApp = pushStatus === "unsupported" && getDesktopBridge() !== null;
  const statusDescription = isMacApp ? MAC_APP_DESCRIPTION : STATUS_DESCRIPTIONS[pushStatus];

  return (
    <SettingsSection
      title="Push notifications"
      description={
        isMacApp
          ? "Desktop notifications from the Mac app; what you receive follows your choices above."
          : "Desktop notifications from your browser. Set per browser; what you receive follows your choices above."
      }
    >
      <SettingsRow controlId={SWITCH_ID} label="Push on this device" description={statusDescription}>
        <div className="flex items-center gap-3">
          {pushStatus === "on" && (
            <Button variant="outline" size="sm" disabled={isBusy} onClick={() => void sendTest()}>
              <Send aria-hidden />
              Send a test
            </Button>
          )}
          <Switch
            id={SWITCH_ID}
            aria-labelledby={`${SWITCH_ID}-label`}
            aria-describedby={`${SWITCH_ID}-description`}
            checked={pushStatus === "on"}
            disabled={isBusy || (pushStatus !== "on" && pushStatus !== "off")}
            onCheckedChange={(isOn) => void (isOn ? turnOn() : turnOff())}
          />
        </div>
      </SettingsRow>
    </SettingsSection>
  );
}
