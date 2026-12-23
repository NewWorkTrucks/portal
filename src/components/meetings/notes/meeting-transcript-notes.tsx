"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { getTranscriptTurns } from "@/lib/meeting-notes";
import type { MeetingNotesProps } from "@/types/meeting-artifact";

/** Formats a transcript offset such as 42000 ms as 0:42, or 1:02:05 past an hour. */
function formatTranscriptTime(milliseconds: number): string {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const paddedSeconds = String(totalSeconds % 60).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${paddedSeconds}`
    : `${minutes}:${paddedSeconds}`;
}

/** The Transcript tab: the conversation from start to end, searchable. */
export default function MeetingTranscriptNotes({ artifact }: MeetingNotesProps) {
  const [searchText, setSearchText] = useState("");

  const turns = useMemo(() => getTranscriptTurns(artifact.transcript), [artifact.transcript]);

  const normalizedSearchText = searchText.trim().toLowerCase();
  const matchingTurns = turns.filter(
    (turn) =>
      normalizedSearchText === "" ||
      turn.text.toLowerCase().includes(normalizedSearchText) ||
      turn.speaker.toLowerCase().includes(normalizedSearchText),
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="sticky top-0 bg-popover">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-8"
          placeholder="Search the transcript"
          aria-label="Search the transcript"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
      </div>
      {matchingTurns.length === 0 ? (
        <p className="text-muted-foreground">
          {turns.length === 0 ? "No transcript was saved for this meeting." : "Nothing matches that search."}
        </p>
      ) : (
        <ol className="flex flex-col gap-4">
          {matchingTurns.map((turn, turnIndex) => (
            <li key={`${turn.startMs}-${turnIndex}`} className="grid grid-cols-[3.5rem_1fr] gap-x-3">
              <span className="text-muted-foreground tabular-nums">{formatTranscriptTime(turn.startMs)}</span>
              <div className="flex flex-col gap-1">
                <span className="font-medium">{turn.speaker}</span>
                <p className="leading-relaxed">{turn.text}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
