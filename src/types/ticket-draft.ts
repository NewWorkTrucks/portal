/** What a form's onSubmit resolves to. Only `false` means "not saved", so the draft is kept. */
export type TicketDraftSaveResult = void | boolean;

/** One field of a form that is on screen now, so the pop-up's draft menu can act on it. */
export type MountedTicketDraft = {
  taskId: string;
  /** An earlier draft is still waiting to be restored or discarded. */
  hasEarlierDraft: boolean;
  /** Saves what's typed. Null when there's nothing new to save; false when the browser refused. */
  saveNow: () => boolean | null;
  /** False when there's no earlier draft waiting to be restored. */
  restore: () => boolean;
  discard: () => void;
};

/** Which field a form keeps a draft under. */
export type TicketDraftTarget = {
  taskId: string;
  field: string;
};
