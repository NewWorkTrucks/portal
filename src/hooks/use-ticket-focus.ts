"use client";

import { useEffect, useRef } from "react";
import { isPopupOpen } from "@/lib/keyboard-shortcuts";

/**
 * Keyboard focus for an open ticket, on top of what the dialog library does. Give both results to the
 * popup element, as `ref` and `finalFocus`.
 */
export function useTicketFocus(taskId: string | null, isOpen: boolean) {
  const popupRef = useRef<HTMLDivElement>(null);
  // The ticket showing at the last pass, or null when the view was closed.
  const shownTaskIdRef = useRef<string | null>(null);

  // A parent or subtask opened from inside the ticket removes the button that had focus, and not
  // every browser then keeps focus in the popup.
  useEffect(() => {
    const previousTaskId = shownTaskIdRef.current;
    shownTaskIdRef.current = isOpen ? taskId : null;
    const popup = popupRef.current;
    if (isOpen && previousTaskId && previousTaskId !== taskId && popup && !popup.contains(document.activeElement)) {
      popup.focus({ preventScroll: true });
    }
  }, [taskId, isOpen]);

  /**
   * The ticket's card, also when it was opened from a link, Cmd+K or Back. `true` leaves it to the
   * library, when the card isn't showing. `false` leaves focus in a dialog that took over (Edit, a note).
   */
  function getFocusTargetAfterClose(): HTMLElement | boolean {
    if (isPopupOpen()) {
      return false;
    }
    const card = taskId ? document.querySelector<HTMLElement>(`[data-task-id="${CSS.escape(taskId)}"]`) : null;
    return card ?? true;
  }

  return { popupRef, getFocusTargetAfterClose };
}
