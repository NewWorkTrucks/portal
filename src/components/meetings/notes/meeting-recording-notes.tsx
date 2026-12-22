"use client";

import { ExternalLink } from "lucide-react";
import { useState } from "react";
import type { MeetingNotesProps } from "@/types/meeting-artifact";

/** The Recording tab: plays the video here, with a link to open it on its own. */
export default function MeetingRecordingNotes({ artifact }: MeetingNotesProps) {
  const [hasPlaybackFailed, setHasPlaybackFailed] = useState(false);

  if (!artifact.recordingUrl) {
    return <p className="text-muted-foreground">No recording was saved for this meeting.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      {hasPlaybackFailed ? (
        <p role="alert" className="text-destructive">
          The recording couldn&rsquo;t play here. Read AI&rsquo;s links expire after a short time: open the meeting in Read AI to watch it.
        </p>
      ) : (
        <video
          controls
          preload="metadata"
          src={artifact.recordingUrl}
          aria-label="Meeting recording"
          className="max-h-[50vh] w-full bg-black"
          onError={() => setHasPlaybackFailed(true)}
        />
      )}
      <a
        href={artifact.recordingUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex w-fit items-center gap-1.5 text-primary underline-offset-4 hover:underline"
      >
        <ExternalLink aria-hidden className="size-4" />
        Open the recording (opens in a new tab)
      </a>
      {artifact.recordingUrlExpiresAt && (
        <p className="text-xs text-muted-foreground">
          This link stops working after {new Date(artifact.recordingUrlExpiresAt).toLocaleString()}.
        </p>
      )}
    </div>
  );
}
