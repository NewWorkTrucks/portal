"use client";

import { Download, FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { getAttachmentPdf, getAttachmentUrl } from "@/api/attachments";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDownloadAttachment } from "@/hooks/use-download-attachment";
import { getAttachmentPreviewKind } from "@/lib/attachments";
import { describeRequestError } from "@/lib/request-error";
import { cn } from "@/lib/utils";
import type { AttachmentPreviewState, AttachmentProps } from "@/types/attachment";

/** The file itself: an image, a PDF, or why it can't be shown. Give it the attachment's id as its key. */
export default function AttachmentPreview({ attachment }: AttachmentProps) {
  const downloadFile = useDownloadAttachment();

  const previewKind = getAttachmentPreviewKind(attachment.mimeType);

  const [previewState, setPreviewState] = useState<AttachmentPreviewState>(
    previewKind === "none" ? { status: "unsupported" } : { status: "loading" },
  );
  const [isImageLoaded, setIsImageLoaded] = useState(false);

  // A board refresh makes a new attachment object for the same file, which mustn't load it again.
  const [openedAttachment] = useState(attachment);

  useEffect(() => {
    if (previewKind === "none") {
      return;
    }
    const abortController = new AbortController();
    let pdfUrl: string | null = null;

    async function loadPreview() {
      try {
        if (previewKind === "image") {
          const imageUrl = await getAttachmentUrl(openedAttachment);
          if (!abortController.signal.aborted) {
            setPreviewState({ status: "ready", url: imageUrl });
          }
          return;
        }
        if (!navigator.pdfViewerEnabled) {
          setPreviewState({ status: "unsupported" });
          return;
        }
        const pdf = await getAttachmentPdf(openedAttachment, abortController.signal);
        if (abortController.signal.aborted) {
          return;
        }
        if (!pdf) {
          setPreviewState({ status: "unsupported" });
          return;
        }
        pdfUrl = URL.createObjectURL(pdf);
        setPreviewState({ status: "ready", url: pdfUrl });
      } catch (loadError) {
        if (!abortController.signal.aborted) {
          setPreviewState({
            status: "error",
            error: describeRequestError(loadError, `open ${openedAttachment.fileName}`),
          });
        }
      }
    }

    void loadPreview();

    return () => {
      abortController.abort();
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [openedAttachment, previewKind]);

  if (previewState.status === "ready" && previewKind === "pdf") {
    return <iframe src={previewState.url} title={attachment.fileName} className="size-full rounded-md border" />;
  }

  if (previewState.status === "loading" || previewState.status === "ready") {
    return (
      <div className="relative flex size-full items-center justify-center" aria-busy={!isImageLoaded}>
        {!isImageLoaded && (
          <>
            <Skeleton className="absolute inset-0" />
            <span role="status" className="sr-only">
              Loading {attachment.fileName}
            </span>
          </>
        )}
        {previewState.status === "ready" && (
          // eslint-disable-next-line @next/next/no-img-element -- a signed Storage URL or local object URL
          <img
            src={previewState.url}
            alt={attachment.fileName}
            className={cn("max-h-full max-w-full rounded-md object-contain", !isImageLoaded && "invisible")}
            onLoad={() => setIsImageLoaded(true)}
            onError={() => setPreviewState({ status: "unsupported" })}
          />
        )}
      </div>
    );
  }

  return (
    <div
      role={previewState.status === "error" ? "alert" : undefined}
      className="flex size-full flex-col items-center justify-center gap-3 rounded-md border border-dashed p-6 text-center text-sm"
    >
      <FileText aria-hidden className="size-8 text-muted-foreground" />
      {previewState.status === "error" ? (
        <>
          <div>
            <p className="font-medium">{previewState.error.title}</p>
            <p className="text-muted-foreground">{previewState.error.description}</p>
          </div>
          <details className="max-w-full text-xs text-muted-foreground">
            <summary className="cursor-pointer">Technical details</summary>
            <p className="mt-1.5 rounded bg-muted px-2 py-1.5 font-mono break-all">
              {previewState.error.technicalDetails}
            </p>
          </details>
        </>
      ) : (
        <div>
          <p className="font-medium">
            {previewKind === "none" ? "This type of file can't be shown here" : "This file can't be shown"}
          </p>
          <p className="text-muted-foreground">
            {previewKind === "none"
              ? "Download it to open it on your device."
              : "It may be damaged, or your browser may not support it. Try downloading it instead."}
          </p>
        </div>
      )}
      <Button variant="outline" onClick={() => void downloadFile(attachment)}>
        <Download aria-hidden />
        Download
      </Button>
    </div>
  );
}
