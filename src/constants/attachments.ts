/** E1-4: Supabase Storage limit per file. */
export const MAX_ATTACHMENT_SIZE_BYTES = 25 * 1024 * 1024;

/** How many files one update, daily update or stage move can carry. Matches the database. */
export const MAX_FILES_PER_UPDATE = 10;

/** The private Storage bucket that card files are kept in. */
export const ATTACHMENT_BUCKET = "kanban-attachments";

/** How long a link to a file works. */
export const ATTACHMENT_URL_LIFETIME_SECONDS = 60 * 60;

/** Photos and screenshots at least this big are re-encoded on upload. Smaller ones stay as they are. */
export const IMAGE_COMPRESSION_MIN_BYTES = 300 * 1024;

/** The longest side, in pixels, that an uploaded image keeps. */
export const IMAGE_COMPRESSION_MAX_SIDE_PIXELS = 2048;

/** WebP quality from 0 to 1 for re-encoded images. */
export const IMAGE_COMPRESSION_WEBP_QUALITY = 0.8;

/** The only types re-encoded on upload. Other files, and images already in another format, upload unchanged. */
export const COMPRESSIBLE_IMAGE_TYPES = ["image/jpeg", "image/png"];
