import { Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatMeetingTime } from "@/lib/meetings";
import { cn } from "@/lib/utils";
import type { MeetingRowProps } from "@/types/meeting";

/** One meeting: its time, title, whether it's on now or over, and a link to join it. */
export default function MeetingRow({ meeting, timing }: MeetingRowProps) {
  return (
    <li className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-sm">
      <time dateTime={meeting.startsAt} className="w-40 shrink-0 text-muted-foreground tabular-nums">
        {formatMeetingTime(meeting)}
      </time>
      <span className={cn("min-w-0 flex-1 font-medium break-words", timing === "ended" && "text-muted-foreground")}>
        {meeting.title}
      </span>
      {timing === "now" && <Badge>Now</Badge>}
      {timing === "ended" && <span className="text-xs text-muted-foreground">Ended</span>}
      {meeting.joinUrl && timing !== "ended" && (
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
    </li>
  );
}
