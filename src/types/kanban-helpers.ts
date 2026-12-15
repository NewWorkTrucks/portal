/** What every helper on a card may do. Reassign and review are never open to helpers. */
export type KanbanHelperOperation = "edit" | "move" | "daily-update" | "attachments";

/** The card's helper list and operation checkboxes, as the Card helpers form saves them. */
export type CardHelpersFormValues = {
  helperNames: string[];
  operations: KanbanHelperOperation[];
  /** Explanation recorded in the card's activity log. Required. */
  note: string;
};
