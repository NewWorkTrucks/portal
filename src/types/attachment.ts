import type { RequestErrorDescription } from "@/types/request-error";

/** A file attached to a Kanban card as work or evidence (E1-4). */
export type KanbanAttachment = {
  id: string;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
  uploadedByName: string;
  uploadedAt: string;
  /** The activity entry (update, daily update or move) it was posted with, if any. */
  activityId?: string;
  /** Live mode: a signed link that expires. Mock mode: a local object URL. */
  url: string;
  /** Live mode: where the file is in Storage, to get a new link when the old one has expired. */
  storagePath?: string;
};

/** How the portal can show a file. "none" means download only. */
export type AttachmentPreviewKind = "image" | "pdf" | "none";

export type AttachmentPreviewState =
  | { status: "loading" }
  | { status: "ready"; url: string }
  /** It isn't a type the portal shows, it's damaged, or this browser can't show it. */
  | { status: "unsupported" }
  | { status: "error"; error: RequestErrorDescription };

export type AttachmentProps = {
  attachment: KanbanAttachment;
};

export type AttachmentGridProps = {
  /** Every file the viewer can move between. */
  attachments: KanbanAttachment[];
  /** How many get a thumbnail; the rest can still be reached in the viewer. All of them when left out. */
  visibleCount?: number;
  /** Names the list for screen readers. */
  label: string;
  /** Adds a menu with Download and Remove to each thumbnail. */
  onRemove?: (attachment: KanbanAttachment) => void;
  canRemove?: boolean;
};

export type AttachmentMenuProps = AttachmentProps & {
  canRemove: boolean;
  onRemove: (attachment: KanbanAttachment) => void;
};

export type AttachmentViewerDialogProps = {
  attachments: KanbanAttachment[];
  /** Kept after the dialog closes, so its content stays during the exit animation. */
  attachmentId: string | null;
  isOpen: boolean;
  onSelectAttachment: (attachmentId: string) => void;
  onOpenChange: (isOpen: boolean) => void;
};
