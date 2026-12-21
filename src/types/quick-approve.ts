import type { KanbanTask } from "@/types/kanban";

/** A card in Needs Review where it is your turn. */
export type WaitingCard = {
  task: KanbanTask;
  /** When it reached you, or null when that history isn't loaded. */
  waitingSince: string | null;
};

export type QuickApproveFormProps = {
  onSubmit: (note: string) => void | Promise<void>;
  onCancel: () => void;
  submitLabel: string;
};
