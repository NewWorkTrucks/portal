"use client";

import { ExternalLink, FileText, Info, ListChecks, MessageSquareText, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { getMeetingArtifact } from "@/api/meeting-artifacts";
import { useDataMode } from "@/components/data-mode-provider";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getMockMeetingArtifact } from "@/data/mock-meeting-artifact";
import { describeRequestError } from "@/lib/request-error";
import type { MeetingArtifact, MeetingDetailDialogProps } from "@/types/meeting-artifact";
import type { RequestErrorDescription } from "@/types/request-error";

type ArtifactLoadResult =
  | { status: "ready"; artifact: MeetingArtifact | null }
  | { status: "error"; error: RequestErrorDescription };

/** The result for one meeting, date and data mode. A result for another request counts as still loading. */
type ArtifactLoadState = { requestKey: string; result: ArtifactLoadResult };

/** Formats a transcript offset such as 42000 ms as 0:42, or 1:02:05 past an hour. */
function formatTranscriptTime(milliseconds: number): string {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const paddedSeconds = String(seconds).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${paddedSeconds}`
    : `${minutes}:${paddedSeconds}`;
}

/**
 * One meeting occurrence: its details first, then the Read AI summary, transcript, recording and
 * action items once Read AI has content for it.
 */
export default function MeetingDetailDialog({
  title,
  meetingId,
  date,
  detailsContent,
  open,
  onOpenChange,
}: MeetingDetailDialogProps) {
  const { dataMode } = useDataMode();

  const [artifactLoadState, setArtifactLoadState] = useState<ArtifactLoadState | null>(null);
  const [transcriptSearchText, setTranscriptSearchText] = useState("");
  const requestKey = `${meetingId}|${date}|${dataMode}`;
  const currentResult = artifactLoadState?.requestKey === requestKey ? artifactLoadState.result : null;

  useEffect(() => {
    if (!open || meetingId === null) {
      return;
    }
    let isCancelled = false;
    async function loadArtifact(loadedMeetingId: string) {
      try {
        const artifact =
          dataMode === "live" ? await getMeetingArtifact(loadedMeetingId, date) : getMockMeetingArtifact(loadedMeetingId);
        if (!isCancelled) {
          setArtifactLoadState({ requestKey, result: { status: "ready", artifact } });
        }
      } catch (loadError) {
        if (!isCancelled) {
          setArtifactLoadState({
            requestKey,
            result: { status: "error", error: describeRequestError(loadError, "load this meeting's Read AI notes") },
          });
        }
      }
    }
    void loadArtifact(meetingId);
    return () => {
      isCancelled = true;
    };
  }, [meetingId, date, dataMode, open, requestKey]);

  const artifact = currentResult?.status === "ready" ? currentResult.artifact : null;
  const isLoadingArtifact = meetingId !== null && currentResult === null;
  const normalizedSearchText = transcriptSearchText.trim().toLowerCase();
  const matchingTranscriptLines = (artifact?.transcript ?? []).filter(
    (transcriptLine) =>
      normalizedSearchText === "" ||
      transcriptLine.text.toLowerCase().includes(normalizedSearchText) ||
      transcriptLine.speaker.toLowerCase().includes(normalizedSearchText),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Details for this meeting, and Read AI notes once they&rsquo;re ready.</DialogDescription>
        </DialogHeader>

        <Tabs key={requestKey} defaultValue="details" className="flex flex-col gap-3">
          <TabsList>
            <TabsTrigger value="details">
              <Info aria-hidden />
              Details
            </TabsTrigger>
            {artifact && (
              <>
                <TabsTrigger value="summary">
                  <FileText aria-hidden />
                  Summary
                </TabsTrigger>
                <TabsTrigger value="transcript">
                  <MessageSquareText aria-hidden />
                  Transcript
                </TabsTrigger>
                <TabsTrigger value="recording">
                  <ExternalLink aria-hidden />
                  Recording
                </TabsTrigger>
                <TabsTrigger value="action-items">
                  <ListChecks aria-hidden />
                  Action items
                </TabsTrigger>
              </>
            )}
          </TabsList>

          <TabsContent value="details">
            {detailsContent}
          </TabsContent>

          {isLoadingArtifact && <p className="text-xs text-muted-foreground">Checking for Read AI notes…</p>}

          {currentResult?.status === "error" && (
            <div role="alert" className="flex flex-col gap-1 text-sm">
              <p className="font-medium text-destructive">{currentResult.error.title}</p>
              <p className="text-muted-foreground">{currentResult.error.description}</p>
              <details className="text-xs text-muted-foreground">
                <summary>Technical details</summary>
                <p>{currentResult.error.technicalDetails}</p>
              </details>
            </div>
          )}

          {artifact && (
            <>
              <TabsContent value="summary" className="flex flex-col gap-4 text-sm">
                <p>{artifact.summary ?? "No summary was made for this meeting."}</p>
                {artifact.keyQuestions.length > 0 && (
                  <section className="flex flex-col gap-1">
                    <h3 className="font-medium">Key questions</h3>
                    <ul className="list-disc pl-5">
                      {artifact.keyQuestions.map((keyQuestion) => (
                        <li key={keyQuestion}>{keyQuestion}</li>
                      ))}
                    </ul>
                  </section>
                )}
                {artifact.topics.length > 0 && (
                  <section className="flex flex-col gap-1">
                    <h3 className="font-medium">Topics</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {artifact.topics.map((topic) => (
                        <Badge key={topic} variant="secondary">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  </section>
                )}
              </TabsContent>

              <TabsContent value="transcript" className="flex flex-col gap-3">
                <div className="relative">
                  <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="pl-8"
                    placeholder="Search the transcript"
                    aria-label="Search the transcript"
                    value={transcriptSearchText}
                    onChange={(event) => setTranscriptSearchText(event.target.value)}
                  />
                </div>
                {matchingTranscriptLines.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {artifact.transcript.length === 0 ? "No transcript was saved for this meeting." : "Nothing matches that search."}
                  </p>
                ) : (
                  <ol className="flex max-h-96 flex-col gap-2 overflow-y-auto text-sm">
                    {matchingTranscriptLines.map((transcriptLine, lineIndex) => (
                      <li key={`${transcriptLine.startMs}-${lineIndex}`} className="grid grid-cols-[3.5rem_7rem_1fr] gap-2">
                        <span className="text-muted-foreground tabular-nums">{formatTranscriptTime(transcriptLine.startMs)}</span>
                        <span className="font-medium">{transcriptLine.speaker}</span>
                        <span>{transcriptLine.text}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </TabsContent>

              <TabsContent value="recording" className="flex flex-col gap-2 text-sm">
                {artifact.recordingUrl ? (
                  <a
                    href={artifact.recordingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-fit items-center gap-1.5 text-primary underline-offset-4 hover:underline"
                  >
                    <ExternalLink aria-hidden className="size-4" />
                    Open the recording (opens in a new tab)
                  </a>
                ) : (
                  <p className="text-muted-foreground">No recording was saved for this meeting.</p>
                )}
                {artifact.recordingUrl && artifact.recordingUrlExpiresAt && (
                  <p className="text-xs text-muted-foreground">
                    This link stops working after {new Date(artifact.recordingUrlExpiresAt).toLocaleString()}.
                  </p>
                )}
              </TabsContent>

              <TabsContent value="action-items" className="flex flex-col gap-2 text-sm">
                {artifact.actionItems.length === 0 ? (
                  <p className="text-muted-foreground">No action items were found in this meeting.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {artifact.actionItems.map((actionItem) => (
                      <li key={actionItem.text} className="flex flex-wrap items-center gap-2">
                        <span>{actionItem.text}</span>
                        {actionItem.owner && <Badge variant="outline">{actionItem.owner}</Badge>}
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>
            </>
          )}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
