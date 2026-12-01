import { getCentralToday } from "@/lib/daily-tasks";
import { formatAuditLogTimestamp } from "@/lib/kanban-audit-log";

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const JUST_NOW_LIMIT_MS = 45 * 1000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const DAYS_BEFORE_MONTHS = 30;
const AVERAGE_DAYS_PER_MONTH = 30.44;
const MONTHS_PER_YEAR = 12;
const AVERAGE_DAYS_PER_YEAR = 365.25;

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// "3 days ago". Always a number, so a month is "1 month ago" rather than "last month".
const RELATIVE_FORMATTER = new Intl.RelativeTimeFormat("en-US", { numeric: "always" });
// "today", "tomorrow" and "yesterday".
const NEARBY_DAY_FORMATTER = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });

const FULL_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatRelativeDays(dayCount: number): string {
  const absoluteDayCount = Math.abs(dayCount);
  if (absoluteDayCount < DAYS_BEFORE_MONTHS) {
    return RELATIVE_FORMATTER.format(dayCount, "day");
  }
  const direction = Math.sign(dayCount);
  const monthCount = Math.round(absoluteDayCount / AVERAGE_DAYS_PER_MONTH);
  if (monthCount < MONTHS_PER_YEAR) {
    return RELATIVE_FORMATTER.format(direction * monthCount, "month");
  }
  return RELATIVE_FORMATTER.format(direction * Math.round(absoluteDayCount / AVERAGE_DAYS_PER_YEAR), "year");
}

/**
 * How long ago a time was, e.g. "5 minutes ago". A time slightly ahead of this device's clock, such
 * as something just posted, reads "just now".
 */
function formatTimeFromNow(isoTimestamp: string, nowTimestamp: number): string {
  const elapsedMs = Math.max(0, nowTimestamp - Date.parse(isoTimestamp));
  if (elapsedMs < JUST_NOW_LIMIT_MS) {
    return "just now";
  }
  const minuteCount = Math.round(elapsedMs / MINUTE_MS);
  if (minuteCount < MINUTES_PER_HOUR) {
    return RELATIVE_FORMATTER.format(-minuteCount, "minute");
  }
  const hourCount = Math.round(minuteCount / MINUTES_PER_HOUR);
  if (hourCount < HOURS_PER_DAY) {
    return RELATIVE_FORMATTER.format(-hourCount, "hour");
  }
  return formatRelativeDays(-Math.round(elapsedMs / DAY_MS));
}

/** How far a day is from today in US Central, e.g. "tomorrow" or "in 3 days", wherever the viewer is. */
function formatDayFromToday(isoDate: string, nowTimestamp: number): string {
  const today = getCentralToday(new Date(nowTimestamp));
  const dayCount = Math.round((Date.parse(`${isoDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
  return Math.abs(dayCount) <= 1 ? NEARBY_DAY_FORMATTER.format(dayCount, "day") : formatRelativeDays(dayCount);
}

/** A past time, or a day before or after today (YYYY-MM-DD), compared with now. */
export function fromNow(date: string, nowTimestamp: number): string {
  return DATE_ONLY_PATTERN.test(date) ? formatDayFromToday(date, nowTimestamp) : formatTimeFromNow(date, nowTimestamp);
}

/** The actual date: "Mon, Nov 23, 2026", or with a time, "Nov 23, 2026, 9:42 AM CST". */
export function formatActualDate(date: string): string {
  return DATE_ONLY_PATTERN.test(date)
    ? FULL_DATE_FORMATTER.format(new Date(`${date}T00:00:00Z`))
    : formatAuditLogTimestamp(date);
}
