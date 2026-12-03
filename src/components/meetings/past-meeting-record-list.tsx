"use client";

import { Check, X } from "lucide-react";
import type { MeetingRecord } from "@/types/meeting-record";

type PastMeetingRecordListProps = {
  records: MeetingRecord[];
};

const DATE_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
};
const TIME_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit", timeZone: "America/Chicago" };

function formatRecordDate(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-US", DATE_FORMAT_OPTIONS);
}

function formatRecordTimeRange(startsAt: string, endsAt: string): string {
  const startLabel = new Date(startsAt).toLocaleTimeString("en-US", TIME_FORMAT_OPTIONS);
  const endLabel = new Date(endsAt).toLocaleTimeString("en-US", TIME_FORMAT_OPTIONS);
  return `${startLabel} – ${endLabel}`;
}

/** Past meeting dates, newest first, with each expected person and whether they marked attendance. */
export default function PastMeetingRecordList({ records }: PastMeetingRecordListProps) {
  return (
    <ul className="divide-y border-t" aria-label="Past meetings">
      {records.map((record) => {
        const attendedCount = record.people.filter((person) => person.attendedAt !== null).length;
        return (
          <li key={record.id} className="flex flex-col gap-2 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h3 className="font-medium">{record.title}</h3>
              <p className="text-sm text-muted-foreground tabular-nums">
                {formatRecordDate(record.date)} · {formatRecordTimeRange(record.startsAt, record.endsAt)}
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              {attendedCount} of {record.people.length} attended
            </p>
            <ul className="flex flex-wrap gap-2" aria-label={`Attendance for ${record.title}`}>
              {record.people.map((person) => (
                <li
                  key={person.personId}
                  className={
                    person.attendedAt === null
                      ? "flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground"
                      : "flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-xs text-foreground"
                  }
                >
                  {person.attendedAt === null ? (
                    <X aria-hidden className="size-3.5 shrink-0" />
                  ) : (
                    <Check aria-hidden className="size-3.5 shrink-0" />
                  )}
                  <span>{person.name}</span>
                  <span className="sr-only">{person.attendedAt === null ? "did not attend" : "attended"}</span>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
