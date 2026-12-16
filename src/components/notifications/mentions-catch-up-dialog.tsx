"use client";

import { CheckCheck, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { listMentionNotifications, markNotificationsRead } from "@/api/notifications";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import RelativeDate from "@/components/relative-date";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { MOCK_NOTIFICATIONS } from "@/data/mock-notifications";
import { useUnreadOnlyPreference } from "@/hooks/use-unread-only-preference";
import { getNotificationHref } from "@/lib/notifications";
import { toPlainNoteText } from "@/lib/rich-note";
import { showRequestErrorToast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { CardNotification, MentionsCatchUpDialogProps, PortalNotification } from "@/types/notification";

function isMentionNotification(notification: PortalNotification): notification is CardNotification {
  return notification.kind === "card" && notification.reason === "mention";
}

function matchesSearch(mention: CardNotification, normalizedSearchText: string): boolean {
  if (normalizedSearchText === "") {
    return true;
  }
  return [mention.taskTitle, mention.actorName ?? "", toPlainNoteText(mention.note)].some((searchableText) =>
    searchableText.toLowerCase().includes(normalizedSearchText),
  );
}

/** Every card where someone @mentioned you in the last two weeks, as a table with an unread switch. */
export default function MentionsCatchUpDialog({ open, onOpenChange }: MentionsCatchUpDialogProps) {
  const router = useRouter();
  const { dataMode } = useDataMode();
  const { currentBusiness, availableBusinesses, selectBusiness } = useCurrentUser();
  const { isUnreadOnly, setUnreadOnly } = useUnreadOnlyPreference();
  const [mentions, setMentions] = useState<CardNotification[] | null>(null);
  const [searchText, setSearchText] = useState("");
  const tableScrollRef = useRef<HTMLDivElement | null>(null);

  const normalizedSearchText = searchText.trim().toLowerCase();

  useEffect(() => {
    if (!open) {
      return;
    }
    let isCancelled = false;
    async function loadMentions() {
      try {
        const loadedMentions =
          dataMode === "mock"
            ? MOCK_NOTIFICATIONS.filter(isMentionNotification)
            : (await listMentionNotifications()).filter(isMentionNotification);
        if (!isCancelled) {
          setMentions(loadedMentions);
        }
      } catch (loadError) {
        if (!isCancelled) {
          setMentions([]);
          showRequestErrorToast(loadError, "load your mentions");
        }
      }
    }
    void loadMentions();
    return () => {
      isCancelled = true;
    };
  }, [open, dataMode]);

  const visibleMentions = useMemo(
    () =>
      (mentions ?? []).filter(
        (mention) => (!isUnreadOnly || !mention.isRead) && matchesSearch(mention, normalizedSearchText),
      ),
    [mentions, isUnreadOnly, normalizedSearchText],
  );

  const firstUnreadMentionId = visibleMentions.find((mention) => !mention.isRead)?.id ?? null;
  const unreadMentionCount = (mentions ?? []).filter((mention) => !mention.isRead).length;

  // Scroll the table to the first unread mention whenever the list or filters change, so the first thing seen is what's still open.
  useEffect(() => {
    if (!open || mentions === null) {
      return;
    }
    const firstUnreadRow = tableScrollRef.current?.querySelector<HTMLElement>('[data-first-unread="true"]');
    firstUnreadRow?.scrollIntoView({ block: "nearest" });
  }, [open, mentions, isUnreadOnly, normalizedSearchText]);

  function markMentionsReadLocally(mentionIds: string[]) {
    setMentions((currentMentions) =>
      currentMentions?.map((mention) => (mentionIds.includes(mention.id) ? { ...mention, isRead: true } : mention)) ?? null,
    );
  }

  function handleClickOpenMention(mention: CardNotification) {
    if (!mention.isRead) {
      markMentionsReadLocally([mention.id]);
      if (dataMode === "live") {
        markNotificationsRead(mention).catch((markError) => showRequestErrorToast(markError, "mark this mention read"));
      }
    }
    // The card may belong to another business; switch to it first, as notifications do.
    if (mention.businessId !== currentBusiness.id && availableBusinesses.some((business) => business.id === mention.businessId)) {
      selectBusiness(mention.businessId);
    }
    onOpenChange(false);
    router.push(getNotificationHref(mention));
  }

  function handleClickMarkAllMentionsRead() {
    const unreadMentionIds = (mentions ?? []).filter((mention) => !mention.isRead).map((mention) => mention.id);
    markMentionsReadLocally(unreadMentionIds);
    if (dataMode === "live") {
      Promise.all(
        (mentions ?? [])
          .filter((mention) => !mention.isRead)
          .map((mention) => markNotificationsRead(mention)),
      ).catch((markError) => showRequestErrorToast(markError, "mark your mentions read"));
    }
  }

  function getEmptyText(): string {
    if (normalizedSearchText !== "") {
      return "Nothing matches that search.";
    }
    if (isUnreadOnly && mentions && mentions.length > 0) {
      return "No unread mentions. Turn off “Unread only” to see the rest.";
    }
    return "No mentions to catch up on.";
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Mentions for you</DialogTitle>
          <DialogDescription>Cards where someone mentioned you in the last 14 days.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-48 flex-1">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-8"
              placeholder="Search by card, person or text"
              aria-label="Search mentions"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={isUnreadOnly} onCheckedChange={setUnreadOnly} aria-label="Unread only" />
            Unread only
          </label>
          <Button variant="outline" size="sm" disabled={unreadMentionCount === 0} onClick={handleClickMarkAllMentionsRead}>
            <CheckCheck aria-hidden />
            Mark all as read
          </Button>
        </div>

        {mentions === null ? (
          <p className="text-sm text-muted-foreground">Loading your mentions…</p>
        ) : visibleMentions.length === 0 ? (
          <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">{getEmptyText()}</p>
        ) : (
          <div ref={tableScrollRef} className="max-h-96 overflow-auto rounded-md border">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-background text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">When</th>
                  <th scope="col" className="px-3 py-2 font-medium">Card</th>
                  <th scope="col" className="px-3 py-2 font-medium">From</th>
                  <th scope="col" className="px-3 py-2 font-medium">What they said</th>
                  <th scope="col" className="px-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleMentions.map((mention) => (
                  <tr
                    key={mention.id}
                    data-first-unread={mention.id === firstUnreadMentionId ? "true" : undefined}
                    className={cn("border-t align-top", !mention.isRead && "bg-primary/5")}
                  >
                    <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                      <RelativeDate date={mention.createdAt} />
                    </td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => handleClickOpenMention(mention)}
                        className="text-left font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        {mention.taskTitle}
                      </button>
                    </td>
                    <td className="px-3 py-2">{mention.actorName ?? "Someone"}</td>
                    <td className="max-w-xs px-3 py-2">
                      <span className="line-clamp-2">{toPlainNoteText(mention.note) || "No note"}</span>
                    </td>
                    <td className="px-3 py-2">
                      <span className={cn("text-xs", mention.isRead ? "text-muted-foreground" : "font-medium text-primary")}>
                        {mention.isRead ? "Read" : "Unread"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
