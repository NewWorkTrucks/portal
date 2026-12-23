import type { KeyboardShortcut } from "@/types/keyboard-shortcut";

const TYPING_SELECTOR = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";
// Base UI adds this to a popup while it fades out, when it can still hold focus.
const CLOSING_SELECTOR = "[data-closed]";
const POPUP_SELECTOR = "[role='dialog'], [role='alertdialog'], [role='menu'], [role='listbox']";
// Base UI gives each toast a dialog role, but a toast isn't something to close before carrying on.
const TOAST_AREA_SELECTOR = "[data-toast-area]";

/** Whether an element is in a popup that's fading out. Those don't count, so quick key presses aren't lost. */
export function isInClosingPopup(element: Element): boolean {
  return element.closest(CLOSING_SELECTOR) !== null;
}

/** Next.js keeps pages you've left in the document, hidden, so only popups people can see count. */
export function isPopupOpen(): boolean {
  return [...document.querySelectorAll(POPUP_SELECTOR)].some(
    (popup) => popup.checkVisibility() && !isInClosingPopup(popup) && !popup.closest(TOAST_AREA_SELECTOR),
  );
}

export function isMacPlatform(): boolean {
  return /mac/i.test(navigator.platform);
}

/**
 * Whether a key press should run a shortcut. Never while a dialog, menu or list is open. On a Mac,
 * Ctrl combinations are left alone because text fields use them.
 */
export function shouldRunShortcut(event: KeyboardEvent, shortcut: KeyboardShortcut): boolean {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey) {
    return false;
  }
  if (event.key.toLowerCase() !== shortcut.key) {
    return false;
  }
  const hasExpectedModifier = isMacPlatform()
    ? event.metaKey === shortcut.hasModifier && !event.ctrlKey
    : event.ctrlKey === shortcut.hasModifier && !event.metaKey;
  // "?" needs Shift on most keyboards. Shift with a letter is a different shortcut.
  const isShiftedLetter = event.shiftKey && /^[a-z]$/.test(shortcut.key);
  if (!hasExpectedModifier || isShiftedLetter) {
    return false;
  }
  const isTyping =
    event.target instanceof Element &&
    event.target.closest(TYPING_SELECTOR) !== null &&
    !isInClosingPopup(event.target);
  if (isTyping && !shortcut.worksWhileTyping) {
    return false;
  }
  return !isPopupOpen();
}
