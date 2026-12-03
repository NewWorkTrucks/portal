export type RelativeDateProps = {
  /** A past time (ISO timestamp), or a day before or after today (YYYY-MM-DD, US Central). */
  date: string;
  /** Off where something around it already shows the actual date on hover. */
  hasTooltip?: boolean;
  /** Lets people reach it with Tab to see the actual date. Never inside a button or link. */
  isFocusable?: boolean;
  /** Shows this actual date text instead, and moves "3 days ago" into the hover hint. */
  shownDate?: string;
  className?: string;
};
