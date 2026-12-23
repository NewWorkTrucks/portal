"use client";

import { ExternalLink, FileText, Info, ListChecks, MessageSquareText } from "lucide-react";
import { useEffect, useState } from "react";
import { getMeetingArtifact } from "@/api/meeting-artifacts";
import { useDataMode } from "@/components/data-mode-provider";
import MeetingActionItemNotes from "@/components/meetings/notes/meeting-action-item-notes";
import MeetingRecordingNotes from "@/components/meetings/notes/meeting-recording-notes";
import MeetingSummaryNotes from "@/components/meetings/notes/meeting-summary-notes";
import MeetingTranscriptNotes from "@/components/meetings/notes/meeting-transcript-notes";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Details for this meeting, and Read AI notes once they&rsquo;re ready.</DialogDescription>
        </DialogHeader>

        <Tabs key={requestKey} defaultValue="details" className="flex min-w-0 flex-col gap-3">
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

          <div className="max-h-[65vh] overflow-y-auto pr-1 text-sm">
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
                <TabsContent value="summary">
                  <MeetingSummaryNotes artifact={artifact} />
                </TabsContent>
                <TabsContent value="transcript">
                  <MeetingTranscriptNotes artifact={artifact} />
                </TabsContent>
                <TabsContent value="recording">
                  <MeetingRecordingNotes artifact={artifact} />
                </TabsContent>
                <TabsContent value="action-items">
                  <MeetingActionItemNotes artifact={artifact} />
                </TabsContent>
              </>
            )}
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
