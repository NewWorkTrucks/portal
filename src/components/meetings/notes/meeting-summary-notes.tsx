"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { MeetingNotesProps } from "@/types/meeting-artifact";

const SHOWN_KEY_POINT_COUNT = 6;

/** The Summary tab: short paragraphs, then key points, with the questions folded away. */
export default function MeetingSummaryNotes({ artifact }: MeetingNotesProps) {
  const [areAllKeyPointsShown, setAreAllKeyPointsShown] = useState(false);

  const paragraphs = artifact.summary?.split(/\n+/).filter((paragraph) => paragraph.trim() !== "") ?? [];
  const shownKeyPoints = areAllKeyPointsShown ? artifact.topics : artifact.topics.slice(0, SHOWN_KEY_POINT_COUNT);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 leading-relaxed">
        {paragraphs.length === 0 && <p className="text-muted-foreground">No summary was made for this meeting.</p>}
        {paragraphs.map((paragraph, paragraphIndex) => (
          <p key={paragraphIndex}>{paragraph}</p>
        ))}
      </div>

      {artifact.topics.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="font-medium">Key points</h3>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 leading-relaxed">
            {shownKeyPoints.map((keyPoint, keyPointIndex) => (
              <li key={keyPointIndex}>{keyPoint}</li>
            ))}
          </ul>
          {artifact.topics.length > SHOWN_KEY_POINT_COUNT && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-fit"
              aria-expanded={areAllKeyPointsShown}
              onClick={() => setAreAllKeyPointsShown(!areAllKeyPointsShown)}
            >
              {areAllKeyPointsShown ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
              {areAllKeyPointsShown ? "Show fewer" : `Show all ${artifact.topics.length}`}
            </Button>
          )}
        </section>
      )}

      {artifact.keyQuestions.length > 0 && (
        <details>
          <summary className="cursor-pointer font-medium">Questions raised ({artifact.keyQuestions.length})</summary>
          <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 leading-relaxed">
            {artifact.keyQuestions.map((keyQuestion, questionIndex) => (
              <li key={questionIndex}>{keyQuestion}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
