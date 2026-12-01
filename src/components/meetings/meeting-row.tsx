import { CalendarPlus, CalendarX2, Ellipsis, PencilLine, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatMeetingDate, formatMeetingTime, getAddToGoogleCalendarUrl } from "@/lib/meetings";
import { cn } from "@/lib/utils";
import type { MeetingRowProps } from "@/types/meeting";

/** One meeting: when it is, who's in it, a link to join, and a menu of what the person can do. */
export default function MeetingRow({
  meeting,
  timing,
  isDateShown,
  peopleNames,
  isOrganizer,
  onEdit,
  onCancelMeeting,
}: MeetingRowProps) {
  const isEnded = timing === "ended";

  return (
    <li className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-sm">
      <time dateTime={meeting.startsAt} className="flex w-40 shrink-0 flex-col text-muted-foreground tabular-nums">
        {isDateShown && <span className="text-xs">{formatMeetingDate(meeting)}</span>}
        {formatMeetingTime(meeting)}
      </time>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className={cn("font-medium break-words", isEnded && "text-muted-foreground")}>{meeting.title}</span>
        <span className="text-xs break-words text-muted-foreground">{peopleNames.join(", ")}</span>
      </div>
      {timing === "now" && <Badge>Now</Badge>}
      {isEnded && <span className="text-xs text-muted-foreground">Ended</span>}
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
      {!isEnded && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-sm" aria-label={`More actions for ${meeting.title}`} />}
          >
            <Ellipsis aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem
              render={<a href={getAddToGoogleCalendarUrl(meeting)} target="_blank" rel="noopener noreferrer" />}
            >
              <CalendarPlus aria-hidden />
              Add to Google Calendar
            </DropdownMenuItem>
            {isOrganizer && (
              <>
                <DropdownMenuItem onClick={() => onEdit(meeting)}>
                  <PencilLine aria-hidden />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onClick={() => onCancelMeeting(meeting)}>
                  <CalendarX2 aria-hidden />
                  Cancel meeting
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  );
}
