import { Check, X } from "lucide-react";
import type { MeetingRecord } from "@/types/meeting-record";

/** How many attended a past meeting date, and each expected person. */
export default function PastMeetingAttendance({ record }: { record: MeetingRecord }) {
  const attendedCount = record.people.filter((person) => person.attendedAt !== null).length;

  return (
    <div className="flex flex-col gap-2">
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
    </div>
  );
}
