import { useCallback, useEffect, useRef, useState } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import {
  getTicketDraftKey,
  readTicketDraft,
  registerMountedTicketDraft,
  removeTicketDraft,
  writeTicketDraft,
} from "@/lib/ticket-drafts";

/**
 * Keeps one field's unsaved text. `value` at mount counts as the saved value: nothing is written
 * until it differs, so opening a form never overwrites an earlier draft.
 * Without a `taskId` (creating a card, or a note that isn't drafted) it does nothing.
 */
export function useTicketDraft(
  taskId: string | undefined,
  field: string,
  value: string,
  onRestore: (draft: string) => void,
) {
  const { signedInUser } = useCurrentUser();
  const draftKey = taskId ? getTicketDraftKey(signedInUser.id, taskId, field) : null;

  const [initialValue] = useState(value);
  // Held in state, so typing before answering the banner doesn't change what Restore brings back.
  const [savedDraft, setSavedDraft] = useState<string | null>(() => {
    const storedDraft = draftKey ? readTicketDraft(draftKey) : null;
    return storedDraft === value ? null : storedDraft;
  });
  // Whether this form has written the draft, and so may remove it when the text is changed back.
  const hasWrittenRef = useRef(false);
  // The earlier draft until it's restored or discarded. A ref, so answering it doesn't re-run the save below.
  const unansweredDraftRef = useRef(savedDraft);

  const saveNow = useCallback((): boolean | null => {
    if (!draftKey || value === initialValue) {
      return null;
    }
    const isSaved = writeTicketDraft(draftKey, value);
    hasWrittenRef.current ||= isSaved;
    return isSaved;
  }, [draftKey, value, initialValue]);

  const discard = useCallback(() => {
    if (draftKey) {
      removeTicketDraft(draftKey);
    }
    hasWrittenRef.current = false;
    unansweredDraftRef.current = null;
    setSavedDraft(null);
  }, [draftKey]);

  /** The banner's Discard: drops the earlier draft, but what's typed now is still kept. */
  function declineDraft() {
    discard();
    saveNow();
  }

  function restore(): boolean {
    if (savedDraft === null) {
      return false;
    }
    onRestore(savedDraft);
    // Stays in storage until the form is saved.
    if (draftKey) {
      writeTicketDraft(draftKey, savedDraft);
    }
    hasWrittenRef.current = true;
    unansweredDraftRef.current = null;
    setSavedDraft(null);
    return true;
  }

  // Saved on every change with no delay, so nothing can be written after a save or a sign-out.
  useEffect(() => {
    if (saveNow() === null && draftKey && hasWrittenRef.current) {
      // Changed back to the saved value: an earlier draft that's still on offer goes back.
      if (unansweredDraftRef.current === null) {
        removeTicketDraft(draftKey);
      } else {
        writeTicketDraft(draftKey, unansweredDraftRef.current);
      }
      hasWrittenRef.current = false;
    }
  }, [saveNow, draftKey]);

  useEffect(() => {
    if (!taskId) {
      return;
    }
    return registerMountedTicketDraft({ taskId, hasEarlierDraft: savedDraft !== null, saveNow, restore, discard });
  });

  return { savedDraft, saveNow, restore, discard, declineDraft };
}
