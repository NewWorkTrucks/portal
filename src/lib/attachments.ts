import {
  COMPRESSIBLE_IMAGE_TYPES,
  IMAGE_COMPRESSION_MAX_SIDE_PIXELS,
  IMAGE_COMPRESSION_MIN_BYTES,
  IMAGE_COMPRESSION_WEBP_QUALITY,
} from "@/constants/attachments";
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

function toWebpFileName(fileName: string): string {
  const baseName = fileName.includes(".") ? fileName.slice(0, fileName.lastIndexOf(".")) : fileName;
  return `${baseName || "image"}.webp`;
}

/**
 * Re-encodes a large JPEG or PNG as WebP, capped at IMAGE_COMPRESSION_MAX_SIDE_PIXELS on its longest
 * side. Returns the original file when it is small, another type, can't be decoded, or the result
 * isn't smaller, so an upload never grows or fails because of compression.
 */
export async function compressImageForUpload(file: File): Promise<File> {
  if (!COMPRESSIBLE_IMAGE_TYPES.includes(file.type) || file.size < IMAGE_COMPRESSION_MIN_BYTES) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, IMAGE_COMPRESSION_MAX_SIDE_PIXELS / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      bitmap.close();
      return file;
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const compressedBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", IMAGE_COMPRESSION_WEBP_QUALITY),
    );
    if (!compressedBlob || compressedBlob.type !== "image/webp" || compressedBlob.size >= file.size) {
      return file;
    }
    return new File([compressedBlob], toWebpFileName(file.name), { type: "image/webp" });
  } catch {
    return file;
  }
}

/** The file's extension for its thumbnail, e.g. "XLSX", or "FILE" when it has none. */
export function getAttachmentTypeLabel(fileName: string): string {
  const extension = fileName.includes(".") ? (fileName.split(".").pop() ?? "") : "";
  return extension && extension.length <= MAX_TYPE_LABEL_LENGTH ? extension.toUpperCase() : "FILE";
}
