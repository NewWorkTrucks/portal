import { ATTACHMENT_BUCKET, ATTACHMENT_URL_LIFETIME_SECONDS } from "@/constants/attachments";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { KanbanAttachment } from "@/types/attachment";

// Real PDFs have this near the start. Browsers look for it in the first 1,024 bytes.
const PDF_MARKER = "%PDF-";
const PDF_MARKER_SEARCH_BYTES = 1024;
const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";

/** A working link to a file. Live mode makes a new one, because the link loaded with the board expires. */
export async function getAttachmentUrl(attachment: KanbanAttachment, isDownload = false): Promise<string> {
  if (!attachment.storagePath) {
    return attachment.url;
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  const { data, error } = await supabase.storage
    .from(ATTACHMENT_BUCKET)
    .createSignedUrl(
      attachment.storagePath,
      ATTACHMENT_URL_LIFETIME_SECONDS,
      isDownload ? { download: attachment.fileName } : undefined,
    );
  if (error) {
    throw error;
  }
  return data.signedUrl;
}

/**
 * A PDF's contents, always marked as a PDF, or null if the file isn't one. The saved file type comes
 * from the uploader, so this stops a web page labeled as a PDF from running when it's shown.
 */
export async function getAttachmentPdf(attachment: KanbanAttachment, signal: AbortSignal): Promise<Blob | null> {
  const response = await fetch(await getAttachmentUrl(attachment), { signal });
  if (!response.ok) {
    throw new Error(`The file couldn't be loaded (HTTP ${response.status}).`);
  }
  const fileContents = await response.arrayBuffer();
  const fileStart = new TextDecoder("latin1").decode(fileContents.slice(0, PDF_MARKER_SEARCH_BYTES));
  return fileStart.includes(PDF_MARKER) ? new Blob([fileContents], { type: "application/pdf" }) : null;
}

/** Saves a file to the person's device, under its own name. */
export async function downloadAttachment(attachment: KanbanAttachment): Promise<void> {
  const downloadLink = document.createElement("a");
  downloadLink.href = await getAttachmentUrl(attachment, true);
  downloadLink.download = attachment.fileName;
  downloadLink.click();
}
