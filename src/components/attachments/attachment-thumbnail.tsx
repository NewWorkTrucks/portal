"use client";

import { FileText } from "lucide-react";
import { useState } from "react";
import { getAttachmentUrl } from "@/api/attachments";
import { getAttachmentPreviewKind, getAttachmentTypeLabel } from "@/lib/attachments";
import type { AttachmentProps } from "@/types/attachment";

/** An image's picture, or an icon and the file type. Give it the attachment's id as its key. */
export default function AttachmentThumbnail({ attachment }: AttachmentProps) {
  // Kept while it's on the page: every board refresh makes new links, which would load the picture again.
  const [imageUrl, setImageUrl] = useState(attachment.url);
  const [hasRetried, setHasRetried] = useState(false);
  const [canShowImage, setCanShowImage] = useState(getAttachmentPreviewKind(attachment.mimeType) === "image");

  /** The link may have expired, so try a new one once before showing the icon. */
  async function handleImageError() {
    if (hasRetried || !attachment.storagePath) {
      setCanShowImage(false);
      return;
    }
    setHasRetried(true);
    try {
      setImageUrl(await getAttachmentUrl(attachment));
    } catch {
      // Opening the file explains what's wrong.
      setCanShowImage(false);
    }
  }

  return (
    <span className="flex aspect-4/3 w-full items-center justify-center overflow-hidden rounded-md border bg-muted/40">
      {canShowImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- a signed Storage URL or local object URL
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
          onError={() => void handleImageError()}
        />
      ) : (
        <span className="flex flex-col items-center gap-1 text-xs font-medium text-muted-foreground">
          <FileText aria-hidden className="size-6" />
          {getAttachmentTypeLabel(attachment.fileName)}
        </span>
      )}
    </span>
  );
}
