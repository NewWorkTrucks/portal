"use client";

import HintTooltip from "@/components/hint-tooltip";
import { useCurrentMinute } from "@/hooks/use-current-minute";
import { formatActualDate, fromNow } from "@/lib/relative-date";
import { cn } from "@/lib/utils";
import type { RelativeDateProps } from "@/types/relative-date";

/**
 * A date compared with now, such as "3 days ago" or "tomorrow", with the actual date on hover. Screen
 * readers get the actual date, which doesn't change every minute. Use it for activity and due dates;
 * schedules, forms, saved text and downloads keep actual dates. Pass shownDate where the actual time
 * should be on screen and "3 days ago" on hover.
 */
export default function RelativeDate({ date, hasTooltip = true, isFocusable = false, shownDate, className }: RelativeDateProps) {
  const nowTimestamp = useCurrentMinute();

  const actualDate = formatActualDate(date);
  const relativeDate = nowTimestamp === null ? actualDate : fromNow(date, nowTimestamp);

  return (
    <HintTooltip label={shownDate ? relativeDate : actualDate} isDisabled={!hasTooltip}>
      {/* "relative" keeps the screen-reader text inside its scroll area, so it can't make the page taller. */}
      <time
        dateTime={date}
        tabIndex={isFocusable ? 0 : undefined}
        className={cn(
          "relative",
          isFocusable && "rounded-sm outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring",
          className,
        )}
      >
        <span aria-hidden>{shownDate ?? relativeDate}</span>
        <span className="sr-only">{shownDate ?? actualDate}</span>
      </time>
    </HintTooltip>
  );
}
