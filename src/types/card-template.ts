import type { KanbanEstimatedTurnaround, KanbanTaskPriority } from "@/types/kanban";

/** What a template fills in. The owner and due date are never saved: they are chosen each time. */
export type CardTemplateFields = {
  title: string;
  description: string;
  priority: KanbanTaskPriority;
  estimatedTurnaround: KanbanEstimatedTurnaround | null;
  /** Each becomes a subtask of the new card, with the same owner. Not used for proposals. */
  subtaskTitles: string[];
};

/** A personal template, applied from the Templates menu. */
export type CardTemplate = {
  id: string;
  name: string;
  fields: CardTemplateFields;
};

export type CardTemplateFormValues = CardTemplateFields & {
  name: string;
};

export type CardTemplatesLoadState =
  | { status: "loading" }
  | { status: "ready"; cardTemplates: CardTemplate[] }
  | { status: "error" };

export type CardTemplatesState = {
  loadState: CardTemplatesLoadState;
  addCardTemplate: (name: string, fields: CardTemplateFields) => Promise<void>;
  updateCardTemplate: (cardTemplateId: string, name: string, fields: CardTemplateFields) => Promise<void>;
  deleteCardTemplate: (cardTemplateId: string) => Promise<void>;
};
