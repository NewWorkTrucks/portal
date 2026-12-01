import { CalendarPlus, TriangleAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { ConnectCalendarPromptProps } from "@/types/meeting";

/** Asks the person to connect their Google Calendar, or to reconnect it, and says what the portal can see. */
export default function ConnectCalendarPrompt({ isReconnecting }: ConnectCalendarPromptProps) {
  return (
    <div className="flex flex-col gap-3 text-sm text-muted-foreground">
      {isReconnecting && (
        <p className="flex items-center gap-2 text-foreground">
          <TriangleAlert aria-hidden className="size-4 shrink-0 text-destructive" />
          The portal can no longer read your calendar. Connect it again to see your meetings.
        </p>
      )}
      <p>
        Connect your Google Calendar to see today&apos;s meetings here. The portal can read your events but can&apos;t
        change them, doesn&apos;t save your meetings, and shows them only to you.
      </p>
      {/* A plain link: next/link would prefetch this route and start connecting before anyone clicks. */}
      <a href="/api/google-calendar/connect" className={buttonVariants({ variant: "outline", className: "w-fit" })}>
        <CalendarPlus aria-hidden />
        {isReconnecting ? "Reconnect Google Calendar" : "Connect Google Calendar"}
      </a>
    </div>
  );
}
