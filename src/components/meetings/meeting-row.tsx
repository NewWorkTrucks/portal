import {
  CalendarCheck,
  CalendarMinus,
  CalendarPlus,
  CalendarX2,
  Ellipsis,
  FileText,
  PencilLine,
  Repeat2,
  Star,
  Users,
  Video,
} from "lucide-react";
import { useState } from "react";
import HintTooltip from "@/components/hint-tooltip";
import AttendanceButton from "@/components/meetings/attendance-button";
import MeetingDetailDialog from "@/components/meetings/meeting-detail-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { describeRecurrence } from "@/lib/kanban-recurrence";
import { getCalendarRule, getMeetingFrom } from "@/lib/meeting-schedule";
import { formatMeetingDate, formatMeetingTime, getAddToGoogleCalendarUrl } from "@/lib/meetings";
import { cn } from "@/lib/utils";
import type { MeetingRowProps } from "@/types/meeting";

/** One date of a meeting: when it is, who's in it, a link to join, and a menu of what the person can do. */
export default function MeetingRow({
  occurrence,
  timing,
  isDateShown,
  people,
  peopleCount,
  isAttended,
  canMarkAttended,
  isOrganizer,
  onEdit,
  onConfirm,
  onShowPeople,
  isSavingAttendance,
  onMarkAttended,
}: MeetingRowProps) {
  const { meeting } = occurrence;
  const isEnded = timing === "ended";
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  // Read AI only fills in meetings that were linked to a calendar event, and only once they've ended.
  const hasCalendarLink = Boolean(meeting.googleEventId);
  const isReadAiWaiting = isEnded && hasCalendarLink && !meeting.hasReadAiContent;
  const canShowDetail = meeting.hasReadAiContent === true || (isEnded && hasCalendarLink);

  function getGoogleCalendarUrl(): string {
    const upcomingMeeting = getMeetingFrom(meeting, occurrence.date);
    return getAddToGoogleCalendarUrl(
      upcomingMeeting,
      upcomingMeeting.recurrence ? getCalendarRule(upcomingMeeting.recurrence) : null,
    );
  }

  return (
    <li className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-sm">
      <time dateTime={occurrence.startsAt} className="flex w-40 shrink-0 flex-col text-muted-foreground tabular-nums">
        {isDateShown && <span className="text-xs">{formatMeetingDate(occurrence)}</span>}
        {formatMeetingTime(occurrence)}
      </time>
      <div className="flex min-w-0 flex-1 basis-52 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-x-1.5">
          <span className={cn("font-medium break-words", isEnded && "text-muted-foreground")}>{meeting.title}</span>
          <HintTooltip label="Who's in this meeting">
            <Button
              variant="ghost"
              size="xs"
              className="text-muted-foreground"
              aria-label={`Who's in ${meeting.title}: ${peopleCount} ${peopleCount === 1 ? "person" : "people"}`}
              onClick={() => onShowPeople(occurrence)}
            >
              <Users aria-hidden />
              {peopleCount}
            </Button>
          </HintTooltip>
        </div>
        <span className="text-xs break-words text-muted-foreground">{people}</span>
        {meeting.recurrence && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Repeat2 aria-hidden className="size-3 shrink-0" />
            Repeats {describeRecurrence(meeting.recurrence)}
          </span>
        )}
      </div>
      {/* Moves to its own line when there isn't room beside the title. */}
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {meeting.audience !== "guests" && (
          <Badge variant="secondary">
            <Star aria-hidden />
            Important
          </Badge>
        )}
        {timing === "now" && <Badge>Now</Badge>}
        {isEnded && <span className="text-xs text-muted-foreground">Ended</span>}
        {hasCalendarLink && (
          <Badge variant="outline">
            <CalendarCheck aria-hidden />
            Calendar
          </Badge>
        )}
        {meeting.hasReadAiContent && <Badge variant="secondary">Transcript ready</Badge>}
        {isReadAiWaiting && <Badge variant="outline">Read AI waiting</Badge>}
        {canShowDetail && (
          <Button variant="outline" size="sm" onClick={() => setIsDetailOpen(true)}>
            <FileText aria-hidden />
            Summary and transcript
          </Button>
        )}
        {canShowDetail && (
          <MeetingDetailDialog
            meetingId={meeting.id}
            meetingTitle={meeting.title}
            occurrenceDate={occurrence.date}
            open={isDetailOpen}
            onOpenChange={setIsDetailOpen}
          />
        )}
        {meeting.joinUrl && !isEnded && (
          <a
            href={meeting.joinUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Join ${meeting.title} (opens in a new tab)`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Video aria-hidden />
            Join
          </a>
        )}
        {canMarkAttended && (
          <AttendanceButton
            meetingTitle={meeting.title}
            isAttended={isAttended}
            isSaving={isSavingAttendance}
            onConfirm={() => onMarkAttended(meeting.id, occurrence.date)}
          />
        )}
        {(!isEnded || meeting.eventUrl) && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon-sm" aria-label={`More actions for ${meeting.title}`} />}
            >
              <Ellipsis aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {meeting.eventUrl ? (
                <DropdownMenuItem render={<a href={meeting.eventUrl} target="_blank" rel="noopener noreferrer" />}>
                  <CalendarCheck aria-hidden />
                  Open calendar event
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem render={<a href={getGoogleCalendarUrl()} target="_blank" rel="noopener noreferrer" />}>
                  <CalendarPlus aria-hidden />
                  Add to Google Calendar
                </DropdownMenuItem>
              )}
              {isOrganizer && !isEnded && (
                <>
                  <DropdownMenuItem onClick={() => onEdit(meeting)}>
                    <PencilLine aria-hidden />
                    {meeting.recurrence ? "Edit all dates from today" : "Edit"}
                  </DropdownMenuItem>
                  {meeting.recurrence && (
                    <DropdownMenuItem onClick={() => onConfirm({ kind: "skip", occurrence })}>
                      <CalendarMinus aria-hidden />
                      Skip {formatMeetingDate(occurrence)}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem variant="destructive" onClick={() => onConfirm({ kind: "cancel", occurrence })}>
                    <CalendarX2 aria-hidden />
                    {meeting.recurrence ? "Cancel all dates" : "Cancel meeting"}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </li>
  );
}
