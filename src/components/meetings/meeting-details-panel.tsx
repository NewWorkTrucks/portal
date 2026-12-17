"use client";

import { ExternalLink, Video } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { describeRecurrence } from "@/lib/kanban-recurrence";
import { formatMeetingDate, formatMeetingTime } from "@/lib/meetings";
import type { MeetingDetailsPanelProps } from "@/types/meeting";

/** The Details tab: when the meeting is, the join link, who's in it, and its calendar event. */
export default function MeetingDetailsPanel({ occurrence, details }: MeetingDetailsPanelProps) {
  const { meeting } = occurrence;
  const recurrenceText = meeting.recurrence ? ` · Repeats ${describeRecurrence(meeting.recurrence)}` : "";
  const externalGuestEmails = meeting.externalGuestEmails ?? [];

  return (
    <div className="flex flex-col gap-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">
          {formatMeetingDate(occurrence)}, {formatMeetingTime(occurrence)}
          {recurrenceText}
        </p>
        {meeting.joinUrl && (
          <a
            href={meeting.joinUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Join ${meeting.title} (opens in a new tab)`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Video aria-hidden />
            Join meeting
          </a>
        )}
      </div>

      {!meeting.joinUrl && <p className="text-muted-foreground">No video link for this meeting.</p>}

      <dl className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-2">
        <dt className="text-muted-foreground">Organizer</dt>
        <dd>{details.organizerName}</dd>

        <dt className="text-muted-foreground">Guests</dt>
        <dd>{details.guestNames.length > 0 ? details.guestNames.join(", ") : "No guests"}</dd>

        {details.audienceText && (
          <>
            <dt className="text-muted-foreground">Audience</dt>
            <dd>{details.audienceText}</dd>
          </>
        )}

        {externalGuestEmails.length > 0 && (
          <>
            <dt className="text-muted-foreground">External</dt>
            <dd className="break-all">{externalGuestEmails.join(", ")}</dd>
          </>
        )}

        {meeting.eventUrl && (
          <>
            <dt className="text-muted-foreground">Calendar</dt>
            <dd>
              <a
                href={meeting.eventUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-primary underline-offset-4 hover:underline"
              >
                <ExternalLink aria-hidden className="size-4" />
                Open in Google Calendar
              </a>
            </dd>
          </>
        )}
      </dl>
    </div>
  );
}
