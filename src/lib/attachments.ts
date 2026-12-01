import type { AttachmentPreviewKind } from "@/types/attachment";

// Shown in an <img>, which never runs scripts, even for SVG.
const VIEWABLE_IMAGE_TYPES = new Set([
  "image/avif",
  "image/bmp",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/svg+xml",
  "image/webp",
]);
const MAX_TYPE_LABEL_LENGTH = 5;

export function getAttachmentPreviewKind(mimeType: string): AttachmentPreviewKind {
  if (VIEWABLE_IMAGE_TYPES.has(mimeType)) {
    return "image";
  }
  return mimeType === "application/pdf" ? "pdf" : "none";
}

/** The file's extension for its thumbnail, e.g. "XLSX", or "FILE" when it has none. */
export function getAttachmentTypeLabel(fileName: string): string {
  const extension = fileName.includes(".") ? (fileName.split(".").pop() ?? "") : "";
  return extension && extension.length <= MAX_TYPE_LABEL_LENGTH ? extension.toUpperCase() : "FILE";
}
