/** Where desktop notifications stand in this browser. */
export type PushStatus =
  | "loading"
  /** The browser can't show them. */
  | "unsupported"
  /** The portal isn't set up to send them yet. */
  | "unavailable"
  /** The person told the browser to block them. */
  | "blocked"
  | "off"
  | "on";
