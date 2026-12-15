import type { KanbanHelperOperation } from "@/types/kanban-helpers";

/** The checkboxes on a card. Every helper on the card gets the ticked ones. */
export const KANBAN_HELPER_OPERATION_OPTIONS: {
  value: KanbanHelperOperation;
  label: string;
  description: string;
}[] = [
  { value: "edit", label: "Edit card fields", description: "Title, description, priority and due date" },
  { value: "move", label: "Move the card", description: "Between the normal stages, and to Needs review" },
  { value: "daily-update", label: "Post daily updates", description: "For a card in Working on it" },
  { value: "attachments", label: "Attach files", description: "Files go in the card's folder" },
];

/** New cards start with every checkbox ticked, matching the database default. */
export const DEFAULT_KANBAN_HELPER_OPERATIONS: KanbanHelperOperation[] = [
  "edit",
  "move",
  "daily-update",
  "attachments",
];
