"use client";

import { Circle, CircleCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import AttendanceButton from "@/components/meetings/attendance-button";
import MentionsCatchUpDialog from "@/components/notifications/mentions-catch-up-dialog";
import { DAILY_TASK_KIND_ICONS } from "@/constants/daily-tasks";
import { getTaskBoardHref } from "@/lib/dashboard";
import { describeDailyTask, formatTaskTime, formatTimeLeft } from "@/lib/daily-tasks";
import { cn } from "@/lib/utils";
import type { DailyTaskItemRowProps } from "@/types/daily-tasks";

/** One to-do: done or open, what to do, and a link to the card or, for a meeting, a button to mark it attended. */
export default function DailyTaskItemRow({
  item,
  businessName,
  isToday,
  nowTimestamp,
  onMarkAttended,
  isSavingAttendance = false,
}: DailyTaskItemRowProps) {
  const { currentBusiness, availableBusinesses, selectBusiness } = useCurrentUser();
  const [isMentionsOpen, setIsMentionsOpen] = useState(false);

  const KindIcon = DAILY_TASK_KIND_ICONS[item.kind];
  const meetingStartTimestamp = item.kind === "meeting" && item.startsAt ? Date.parse(item.startsAt) : null;
  // nowTimestamp is 0 where the time isn't tracked, such as history.
  const hasMeetingStarted =
    meetingStartTimestamp !== null && nowTimestamp > 0 && nowTimestamp >= meetingStartTimestamp;
  const statusText = getStatusText();
  const { meetingId } = item;
  // US-1.2: a past daily update that never came is called out, so the record is easy to spot.
  const isMissedDailyUpdate = item.kind === "daily-update" && !item.isDone && !isToday;
  const detailText = [
    item.kind === "catch-up" && item.totalCount !== null ? `${item.doneCount ?? 0} of ${item.totalCount} seen` : null,
    businessName,
    statusText,
  ]
    .filter(Boolean)
    .join(" · ");

  function getStatusText(): string {
    if (item.isDone) {
      return item.doneAt ? `Done ${formatTaskTime(item.doneAt)}` : "Done";
    }
    if (item.kind === "daily-update") {
      if (!isToday) {
        return "Missed: no update by 6 PM";
      }
      return nowTimestamp > 0 ? `Due by 6 PM · ${formatTimeLeft(item.dueBy, nowTimestamp)}` : "Due by 6 PM";
    }
    if (item.kind === "meeting" && item.startsAt && isToday && nowTimestamp > 0 && !hasMeetingStarted) {
      return `Starts ${formatTaskTime(item.startsAt)}`;
    }
    return isToday ? "Due today" : "Not done";
  }

  // The card may belong to another business; switch to it first, as notifications do.
  function handleClickCardLink() {
    if (
      item.businessId &&
      item.businessId !== currentBusiness.id &&
      availableBusinesses.some((business) => business.id === item.businessId)
    ) {
      selectBusiness(item.businessId);
    }
  }

  const rowContent = (
    <>
      {item.isDone ? (
        <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
      ) : (
        <Circle aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn("break-words", item.isDone && "text-muted-foreground line-through decoration-muted-foreground/50")}>
          {describeDailyTask(item, isToday)}
        </span>
        <span
          className={cn(
            "flex items-center gap-1 text-xs text-muted-foreground",
            isMissedDailyUpdate && "font-medium text-red-700 dark:text-red-300",
          )}
        >
          <KindIcon aria-hidden className="size-3 shrink-0" />
          {detailText}
        </span>
      </span>
      <span className="sr-only">{item.isDone ? "(done)" : "(not done)"}</span>
    </>
  );

  return (
    <li>
      {item.kind === "catch-up" ? (
        <>
          <button
            type="button"
            onClick={() => setIsMentionsOpen(true)}
            className="flex min-h-11 w-full items-start gap-2.5 px-3 py-2 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            {rowContent}
          </button>
          <MentionsCatchUpDialog open={isMentionsOpen} onOpenChange={setIsMentionsOpen} />
        </>
      ) : item.taskId ? (
        <Link
          href={getTaskBoardHref(item.taskId)}
          onClick={handleClickCardLink}
          className="flex min-h-11 items-start gap-2.5 px-3 py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          {rowContent}
        </Link>
      ) : (
        <div className="flex min-h-11 items-start gap-2.5 px-3 py-2 text-sm">
          {rowContent}
          {item.kind === "meeting" && meetingId && onMarkAttended && (item.isDone || hasMeetingStarted) && (
            <AttendanceButton
              meetingTitle={item.title ?? "this meeting"}
              isAttended={item.isDone}
              isSaving={isSavingAttendance}
              onConfirm={() => onMarkAttended(meetingId)}
            />
          )}
        </div>
      )}
    </li>
  );
}
