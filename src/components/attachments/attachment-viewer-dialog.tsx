"use client";

import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { type KeyboardEvent, useRef } from "react";
import RelativeDate from "@/components/relative-date";
import AttachmentPreview from "@/components/attachments/attachment-preview";
import HintTooltip from "@/components/hint-tooltip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDownloadAttachment } from "@/hooks/use-download-attachment";
import { useRecordOpened } from "@/hooks/use-record-activity";
import { formatFileSize } from "@/lib/kanban-stages";
import type { AttachmentViewerDialogProps } from "@/types/attachment";

/**
 * Shows one file at a time. Previous, Next and the left and right arrow keys move between files, and
 * go around from the last one to the first.
 */
export default function AttachmentViewerDialog({
  attachments,
  attachmentId,
  isOpen,
  onSelectAttachment,
  onOpenChange,
}: AttachmentViewerDialogProps) {
  const downloadFile = useDownloadAttachment();
  // Focused first, so the arrow keys work straight away and no button's tooltip opens.
  const previewAreaRef = useRef<HTMLDivElement>(null);

  const attachmentIndex = attachments.findIndex((attachment) => attachment.id === attachmentId);
  const attachment = attachments[attachmentIndex];
  const hasSeveralFiles = attachments.length > 1;
  useRecordOpened("open-file", isOpen && attachment ? attachment.id : null);

  function showFile(step: 1 | -1) {
    // A PDF can take keyboard focus, which would be lost when it's replaced, and the arrow keys with it.
    if (document.activeElement instanceof HTMLIFrameElement) {
      previewAreaRef.current?.focus();
    }
    const nextIndex = (attachmentIndex + step + attachments.length) % attachments.length;
    onSelectAttachment(attachments[nextIndex].id);
  }

  function handleKeyDown(event: KeyboardEvent) {
    const hasModifier = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
    if (!hasSeveralFiles || hasModifier || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    showFile(event.key === "ArrowRight" ? 1 : -1);
  }

  return (
    // Closes by itself if someone removes the file while it's open.
    <Dialog open={isOpen && attachment !== undefined} onOpenChange={onOpenChange}>
      <DialogContent
        className="grid-rows-[auto_minmax(0,1fr)] sm:h-[85dvh] sm:max-w-[min(64rem,calc(100%-2rem))]"
        initialFocus={previewAreaRef}
        onKeyDown={handleKeyDown}
      >
        {attachment && (
          <>
            <div className="flex min-w-0 items-start gap-2 pr-8">
              <DialogHeader className="min-w-0 flex-1">
                <DialogTitle className="break-words">{attachment.fileName}</DialogTitle>
                <DialogDescription aria-live="polite">
                  {hasSeveralFiles && `${attachmentIndex + 1} of ${attachments.length} · `}
                  {formatFileSize(attachment.sizeBytes)} · {attachment.uploadedByName} ·{" "}
                  <RelativeDate date={attachment.uploadedAt} />
                </DialogDescription>
              </DialogHeader>
              <HintTooltip label="Download">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="-mt-2 shrink-0"
                  aria-label={`Download ${attachment.fileName}`}
                  onClick={() => void downloadFile(attachment)}
                >
                  <Download aria-hidden />
                </Button>
              </HintTooltip>
            </div>

            <div className="flex min-h-0 items-center gap-2">
              {hasSeveralFiles && (
                <HintTooltip label="Previous file">
                  <Button variant="ghost" size="icon" aria-label="Previous file" onClick={() => showFile(-1)}>
                    <ChevronLeft aria-hidden />
                  </Button>
                </HintTooltip>
              )}
              <div ref={previewAreaRef} tabIndex={-1} className="h-full min-w-0 flex-1 outline-none">
                <AttachmentPreview key={attachment.id} attachment={attachment} />
              </div>
              {hasSeveralFiles && (
                <HintTooltip label="Next file">
                  <Button variant="ghost" size="icon" aria-label="Next file" onClick={() => showFile(1)}>
                    <ChevronRight aria-hidden />
                  </Button>
                </HintTooltip>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
