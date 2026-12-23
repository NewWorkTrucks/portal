"use client";

import { Bell, CheckCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import RelativeDate from "@/components/relative-date";
import { useCurrentUser } from "@/components/current-user-provider";
import { usePortalNotifications } from "@/components/notifications/use-portal-notifications";
import { useUnreadOnlyPreference } from "@/hooks/use-unread-only-preference";
import HintTooltip from "@/components/hint-tooltip";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import UserAvatar from "@/components/user-avatar";
import { getDesktopBridge } from "@/lib/desktop-app";
import { describeNotification, getNotificationHref } from "@/lib/notifications";
import { toPlainNoteText } from "@/lib/rich-note";
import { cn } from "@/lib/utils";
import type { PortalNotification } from "@/types/notification";

// Shown on the badge; anything above reads "9+".
const MAX_BADGE_COUNT = 9;

/** The header bell: unread count, recent notifications, and a link to each card or proposal (E3-3, US-3.9). */
export default function NotificationsMenu() {
  const { notifications, unreadCount, markRead } = usePortalNotifications();
  const { currentBusiness, availableBusinesses, selectBusiness } =
    useCurrentUser();
  const router = useRouter();
  const { isUnreadOnly, setUnreadOnly } = useUnreadOnlyPreference();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const notificationListRef = useRef<HTMLDivElement | null>(null);

  const visibleNotifications = isUnreadOnly
    ? notifications.filter((notification) => !notification.isRead)
    : notifications;

  // Scroll to the first unread item when the menu opens or the switch changes, so the first thing seen is what's still open.
  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }
    const animationFrameId = requestAnimationFrame(() => {
      const firstUnreadItem = notificationListRef.current?.querySelector<HTMLElement>('[data-first-unread="true"]');
      firstUnreadItem?.scrollIntoView({ block: "nearest" });
    });
    return () => cancelAnimationFrame(animationFrameId);
  }, [isMenuOpen, isUnreadOnly]);

  const firstUnreadNotificationId = visibleNotifications.find((notification) => !notification.isRead)?.id ?? null;

  const badgeLabel =
    unreadCount > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : String(unreadCount);

  function handleClickNotification(notification: PortalNotification) {
    if (!notification.isRead) {
      void markRead(notification);
    }
    // A meeting reminder has no business, so it opens without switching.
    const notificationBusinessId = notification.businessId;
    if (
      notificationBusinessId &&
      notificationBusinessId !== currentBusiness.id &&
      availableBusinesses.some(
        (business) => business.id === notificationBusinessId,
      )
    ) {
      selectBusiness(notificationBusinessId);
    }
    // The board or the Proposals page opens it from the URL once it has loaded.
    router.push(getNotificationHref(notification));
  }

  function handleClickMarkAllRead() {
    void markRead(null);
  }

  // The Mac app's Dock badge. Cleared when the bell goes away, such as on signing out.
  useEffect(() => {
    const desktopBridge = getDesktopBridge();
    desktopBridge?.setUnreadCount(unreadCount);
    return () => desktopBridge?.setUnreadCount(0);
  }, [unreadCount]);

  // The summary notification has no id, and an older one may be gone: the window showing is enough.
  const handleDesktopNotificationClick = useEffectEvent((notificationId: string) => {
    const clickedNotification = notifications.find((notification) => notification.id === notificationId);
    if (clickedNotification) {
      handleClickNotification(clickedNotification);
    }
  });

  useEffect(() => getDesktopBridge()?.onNotificationClick((notificationId) => handleDesktopNotificationClick(notificationId)), []);

  return (
    <DropdownMenu onOpenChange={setIsMenuOpen}>
      <HintTooltip label="Notifications" side="bottom">
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={
                unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : "Notifications"
              }
              data-tour="notifications"
            />
          }
        >
          <Bell aria-hidden />
          {unreadCount > 0 && (
            <span
              aria-hidden
              className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-white"
            >
              {badgeLabel}
            </span>
          )}
        </DropdownMenuTrigger>
      </HintTooltip>

      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Notifications</DropdownMenuLabel>
          <label className="flex items-center justify-between gap-2 px-2 pb-1.5 text-sm">
            Unread only
            <Switch
              size="sm"
              checked={isUnreadOnly}
              onCheckedChange={setUnreadOnly}
              aria-label="Unread only"
            />
          </label>
          {visibleNotifications.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              {isUnreadOnly ? "No unread notifications." : "You\u2019re all caught up."}
            </p>
          ) : (
            <div ref={notificationListRef} className="max-h-96 overflow-y-auto">
              {visibleNotifications.map((notification) => (
                <DropdownMenuItem
                  key={notification.id}
                  data-first-unread={notification.id === firstUnreadNotificationId ? "true" : undefined}
                  onClick={() => handleClickNotification(notification)}
                  className={cn(
                    "items-start gap-2.5 py-2",
                    !notification.isRead && "bg-primary/5",
                  )}
                >
                  {notification.actorName ? (
                    <UserAvatar
                      name={notification.actorName}
                      className="mt-0.5 shrink-0"
                    />
                  ) : (
                    <Bell aria-hidden className="mt-1" />
                  )}
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span
                      className={cn(
                        "text-sm leading-snug",
                        !notification.isRead && "font-medium",
                      )}
                    >
                      {describeNotification(notification)}
                    </span>
                    {notification.note && (
                      <span className="line-clamp-2 text-xs text-muted-foreground">
                        {toPlainNoteText(notification.note)}
                      </span>
                    )}
                    <span className="text-[11px] text-muted-foreground">
                      <RelativeDate date={notification.createdAt} />
                    </span>
                  </span>
                  {!notification.isRead && (
                    <span
                      aria-label="Unread"
                      className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                    />
                  )}
                </DropdownMenuItem>
              ))}
            </div>
          )}
        </DropdownMenuGroup>

        {unreadCount > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleClickMarkAllRead}>
              <CheckCheck aria-hidden />
              Mark all as read
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
