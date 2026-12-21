"use client";

import { useEffect, useState } from "react";
import { useDataMode } from "@/components/data-mode-provider";
import { getPushStatus, PUSH_CHANGE_EVENT, sendTestNotification, turnOffPush, turnOnPush } from "@/lib/push-notifications";
import { showRequestErrorToast } from "@/lib/toast";
import type { PushStatus } from "@/types/push-notifications";

type PushNotificationsValue = {
  pushStatus: PushStatus;
  isBusy: boolean;
  turnOn: () => Promise<void>;
  turnOff: () => Promise<void>;
  sendTest: () => Promise<void>;
};

/** Desktop notifications for this browser, shared by the Settings card and the banner. */
export function usePushNotifications(): PushNotificationsValue {
  const { dataMode } = useDataMode();

  const [pushStatus, setPushStatus] = useState<PushStatus>("loading");
  const [isBusy, setIsBusy] = useState(false);

  async function run(action: () => Promise<void>, description: string) {
    setIsBusy(true);
    try {
      await action();
    } catch (error) {
      showRequestErrorToast(error, description);
    } finally {
      setIsBusy(false);
    }
  }

  useEffect(() => {
    let isCancelled = false;
    function refreshStatus() {
      getPushStatus(dataMode)
        .then((nextStatus) => {
          if (!isCancelled) {
            setPushStatus(nextStatus);
          }
        })
        .catch((error: unknown) => showRequestErrorToast(error, "check desktop notifications"));
    }
    refreshStatus();
    window.addEventListener(PUSH_CHANGE_EVENT, refreshStatus);
    return () => {
      isCancelled = true;
      window.removeEventListener(PUSH_CHANGE_EVENT, refreshStatus);
    };
  }, [dataMode]);

  return {
    pushStatus,
    isBusy,
    turnOn: () => run(() => turnOnPush(dataMode), "turn on notifications"),
    turnOff: () => run(() => turnOffPush(dataMode), "turn off notifications"),
    sendTest: () => run(() => sendTestNotification(dataMode), "send a test notification"),
  };
}
