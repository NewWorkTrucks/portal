"use client";

import { useState } from "react";
import AttachmentMenu from "@/components/attachments/attachment-menu";
import AttachmentThumbnail from "@/components/attachments/attachment-thumbnail";
import AttachmentViewerDialog from "@/components/attachments/attachment-viewer-dialog";
import { formatFileSize } from "@/lib/kanban-stages";
import type { AttachmentGridProps } from "@/types/attachment";

/** Files side by side as thumbnails (E1-4). Clicking one opens it in a viewer instead of downloading it. */
export default function AttachmentGrid({
  attachments,
  visibleCount = attachments.length,
  label,
  onRemove,
  canRemove = false,
}: AttachmentGridProps) {
  const [viewedAttachmentId, setViewedAttachmentId] = useState<string | null>(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);

  function handleClickThumbnail(attachmentId: string) {
    setViewedAttachmentId(attachmentId);
    setIsViewerOpen(true);
  }

  return (
    <>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3" aria-label={label}>
        {attachments.slice(0, visibleCount).map((attachment) => (
          <li key={attachment.id} className="relative min-w-0">
            <button
              type="button"
              onClick={() => handleClickThumbnail(attachment.id)}
              title={attachment.fileName}
              aria-label={`View ${attachment.fileName}, ${formatFileSize(attachment.sizeBytes)}`}
              className="flex w-full cursor-pointer flex-col gap-1 rounded-md text-left text-xs outline-offset-2 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <AttachmentThumbnail attachment={attachment} />
              <span className="flex w-full min-w-0 flex-col">
                <span className="truncate font-medium">{attachment.fileName}</span>
                <span className="text-muted-foreground">{formatFileSize(attachment.sizeBytes)}</span>
              </span>
            </button>
            {onRemove && <AttachmentMenu attachment={attachment} canRemove={canRemove} onRemove={onRemove} />}
          </li>
        ))}
      </ul>

      <AttachmentViewerDialog
        attachments={attachments}
        attachmentId={viewedAttachmentId}
        isOpen={isViewerOpen}
        onSelectAttachment={setViewedAttachmentId}
        onOpenChange={setIsViewerOpen}
      />
    </>
  );
}
