"use client";

import UserAvatar from "@/components/user-avatar";
import type { MeetingAttendanceTotal } from "@/types/meeting-record";

type PastAttendanceTotalsListProps = {
  totals: MeetingAttendanceTotal[];
};

/** Per-person attendance across the date range: attended out of expected, and the share. */
export default function PastAttendanceTotalsList({ totals }: PastAttendanceTotalsListProps) {
  return (
    <ul className="divide-y border-t" aria-label="Attendance by person">
      {totals.map((total) => {
        const attendedShare = total.expected === 0 ? 0 : Math.round((total.attended / total.expected) * 100);
        return (
          <li key={total.personId} className="flex items-center gap-3 py-3">
            <UserAvatar name={total.name} size="default" />
            <span className="min-w-0 flex-1 truncate font-medium">{total.name}</span>
            <span className="text-sm text-muted-foreground tabular-nums">
              {total.attended} of {total.expected} attended
            </span>
            <span className="w-12 text-right text-sm font-medium tabular-nums">{attendedShare}%</span>
          </li>
        );
      })}
    </ul>
  );
}
