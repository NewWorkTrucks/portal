"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { listNotifications, markNotificationsRead } from "@/api/notifications";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { MOCK_NOTIFICATIONS } from "@/data/mock-notifications";
import { readNotificationSoundPreferences } from "@/hooks/use-notification-sound-preferences";
import { showDesktopNotifications } from "@/lib/desktop-app";
import { playSoundForNewNotifications } from "@/lib/notification-sound-player";
import { findNewNotifications } from "@/lib/notification-sounds";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { showRequestErrorToast } from "@/lib/toast";
import type { PortalNotification } from "@/types/notification";

type PortalNotificationsHookValue = {
  notifications: PortalNotification[];
  unreadCount: number;
  /** Marks one notification read, or all of them when it's null. */
  markRead: (notification: PortalNotification | null) => Promise<void>;
};

function markListRead(
  notifications: PortalNotification[],
  readNotification: PortalNotification | null,
) {
  return notifications.map((notification) =>
    readNotification === null || readNotification.id === notification.id
      ? { ...notification, isRead: true }
      : notification,
  );
}

/**
 * The signed-in person's card and proposal notifications and reminders (E3-3, US-3.9). Mock mode uses sample data in memory; live mode
 * loads from Supabase and reloads whenever a notification of theirs arrives or changes.
 */
export function usePortalNotifications(): PortalNotificationsHookValue {
  const { dataMode } = useDataMode();
  const { signedInUser } = useCurrentUser();
  const supabase = dataMode === "live" ? getSupabaseBrowserClient() : null;

  const [notifications, setNotifications] = useState<PortalNotification[]>(
    dataMode === "mock" ? MOCK_NOTIFICATIONS : [],
  );
  const [liveUnreadCount, setLiveUnreadCount] = useState(0);
  // Null until the first load, so what was already waiting makes no sound.
  const seenIdsRef = useRef<Set<string> | null>(null);

  const unreadCount =
    dataMode === "mock"
      ? notifications.filter((notification) => !notification.isRead).length
      : liveUnreadCount;

  const loadNotifications = useCallback(async () => {
    try {
      const notificationsState = await listNotifications();
      setNotifications(notificationsState.notifications);
      setLiveUnreadCount(notificationsState.unreadCount);

      const seenIds = seenIdsRef.current;
      const arrived = seenIds ? findNewNotifications(notificationsState.notifications, seenIds) : [];
      seenIdsRef.current = new Set([...(seenIds ?? []), ...notificationsState.notifications.map(({ id }) => id)]);
      void playSoundForNewNotifications(arrived, readNotificationSoundPreferences());
      showDesktopNotifications(arrived);
    } catch (error) {
      // A background refresh: keep what's shown and try again on the next change.
      console.error("Couldn't load notifications", error);
    }
  }, []);

  const markRead = useCallback(
    async (notification: PortalNotification | null) => {
      setNotifications((currentNotifications) =>
        markListRead(currentNotifications, notification),
      );
      if (dataMode === "mock") {
        return;
      }
      try {
        await markNotificationsRead(notification);
      } catch (error) {
        showRequestErrorToast(error, "mark notifications read");
      }
      await loadNotifications();
    },
    [dataMode, loadNotifications],
  );

  useEffect(() => {
    if (!supabase) {
      return;
    }
    seenIdsRef.current = null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading external data on mount
    void loadNotifications();

    // RLS limits Realtime to the signed-in person's own rows; the filter just narrows the stream.
    const realtimeChannel = supabase
      .channel(`kanban-notifications-${signedInUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "kanban_notifications",
          filter: `recipient_id=eq.${signedInUser.id}`,
        },
        () => void loadNotifications(),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "kanban_proposal_notifications",
          filter: `recipient_id=eq.${signedInUser.id}`,
        },
        () => void loadNotifications(),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "portal_reminders",
          filter: `recipient_id=eq.${signedInUser.id}`,
        },
        () => void loadNotifications(),
      )
      // Reports SUBSCRIBED again after every rejoin, which catches up after sleep or a dropped connection.
      .subscribe((subscriptionStatus) => {
        if (subscriptionStatus === "SUBSCRIBED") {
          void loadNotifications();
        }
      });

    return () => {
      void supabase.removeChannel(realtimeChannel);
    };
  }, [supabase, signedInUser.id, loadNotifications]);

  return { notifications, unreadCount, markRead };
}
