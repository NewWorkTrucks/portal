"use client";

import { ChevronDown, ChevronRight, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import RelativeDate from "@/components/relative-date";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/user-avatar";
import { ACCESS_LOG_ENTRIES_PER_SESSION_STEP, ACCESS_LOG_SOURCE_LABELS } from "@/constants/access-log";
import { describeSessionActivity, formatEntryTime, formatSessionTimes, getAccessLogItemHref } from "@/lib/access-log";
import { describeAccessLogEntry } from "@/lib/access-log-sentences";
import { showRequestErrorToast } from "@/lib/toast";
import type { AccessLogEntry, AccessLogSessionRowProps, AccessLogTicketLabels } from "@/types/access-log";

const ENTRY_COLUMNS = "grid gap-x-3 lg:grid-cols-[9.5rem_minmax(0,1fr)_17rem]";

/** One session in the access log. Opening it loads its entries, newest first, 50 at a time. */
export default function AccessLogSessionRow({ session, filters, reader }: AccessLogSessionRowProps) {
  const entriesId = useId();

  const [isExpanded, setIsExpanded] = useState(false);
  const [entries, setEntries] = useState<AccessLogEntry[]>([]);
  const [ticketLabels, setTicketLabels] = useState<AccessLogTicketLabels>({});
  const [isLoading, setIsLoading] = useState(false);

  const personName = session.personName || "Not signed in";
  const hiddenEntryCount = session.entryCount - entries.length;

  // Separate from the entries: without ticket numbers the sentences still read "a card".
  async function loadTicketLabels(loadedEntries: AccessLogEntry[]) {
    try {
      const loadedLabels = await reader.getTicketLabels(loadedEntries);
      setTicketLabels((previousLabels) => ({ ...previousLabels, ...loadedLabels }));
    } catch (loadError) {
      showRequestErrorToast(loadError, "load the ticket numbers");
    }
  }

  async function loadMoreEntries() {
    setIsLoading(true);
    try {
      const olderEntries = await reader.getEntries(filters, {
        session,
        before: entries[entries.length - 1],
        limit: ACCESS_LOG_ENTRIES_PER_SESSION_STEP,
      });
      setEntries((previousEntries) => [...previousEntries, ...olderEntries]);
      void loadTicketLabels(olderEntries);
    } catch (loadError) {
      showRequestErrorToast(loadError, "load this session's entries");
    } finally {
      setIsLoading(false);
    }
  }

  function handleClickToggle() {
    setIsExpanded(!isExpanded);
    if (!isExpanded && entries.length === 0) {
      void loadMoreEntries();
    }
  }

  return (
    <li className="border-b">
      <button
        type="button"
        onClick={handleClickToggle}
        aria-expanded={isExpanded}
        aria-controls={entriesId}
        className="grid w-full cursor-pointer grid-cols-[1rem_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 py-2.5 text-left text-sm hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring md:grid-cols-[1rem_10rem_13rem_minmax(0,1fr)_8rem]"
      >
        {isExpanded ? <ChevronDown aria-hidden className="size-4" /> : <ChevronRight aria-hidden className="size-4" />}
        <span className="flex min-w-0 items-center gap-2 font-medium">
          <UserAvatar name={personName} className="size-5" />
          <span className="truncate">{personName}</span>
        </span>
        <span className="col-start-2 md:col-start-auto">
          <RelativeDate date={session.endedAt} shownDate={formatSessionTimes(session)} />
        </span>
        <span className="col-start-2 md:col-start-auto">{describeSessionActivity(session)}</span>
        <span className="col-start-2 break-all text-muted-foreground md:col-start-auto">
          {session.ipAddress ?? "Unknown address"}
        </span>
      </button>
      <div id={entriesId} hidden={!isExpanded} className="mb-2 ml-7 rounded-md bg-muted/50 px-3 py-2 text-sm">
        {entries.length > 0 && (
          <div aria-hidden className={`${ENTRY_COLUMNS} hidden pb-1 text-xs font-medium text-muted-foreground lg:grid`}>
            <span>Time</span>
            <span>What happened</span>
            <span>Technical details</span>
          </div>
        )}
        <ul className="flex flex-col gap-2 lg:gap-1">
          {entries.map((entry) => {
            const itemHref = getAccessLogItemHref(entry);
            return (
              <li key={entry.id} className={ENTRY_COLUMNS}>
                <span className="text-muted-foreground">
                  <RelativeDate date={entry.occurredAt} shownDate={formatEntryTime(entry.occurredAt)} isFocusable />
                </span>
                <span className="min-w-0">
                  {describeAccessLogEntry(entry, ticketLabels)}
                  {itemHref && (
                    <Link href={itemHref} className="ml-2 inline-flex items-center gap-1 text-xs underline-offset-2 hover:underline">
                      <ExternalLink aria-hidden className="size-3" />
                      Open
                    </Link>
                  )}
                </span>
                <span className="min-w-0 break-all text-xs text-muted-foreground">
                  {ACCESS_LOG_SOURCE_LABELS[entry.source]} · {entry.path}
                  {entry.outcome === "blocked-phone" && " · blocked (phone)"}
                </span>
              </li>
            );
          })}
        </ul>
        {isLoading && <p className="text-muted-foreground">Loading…</p>}
        {!isLoading && hiddenEntryCount > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => void loadMoreEntries()}>
            <ChevronDown aria-hidden />
            Show {Math.min(hiddenEntryCount, ACCESS_LOG_ENTRIES_PER_SESSION_STEP)} more
          </Button>
        )}
      </div>
    </li>
  );
}
