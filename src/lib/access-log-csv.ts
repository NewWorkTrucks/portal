import { ACCESS_LOG_SOURCE_LABELS } from "@/constants/access-log";
import { describeAccessLogEntry } from "@/lib/access-log-sentences";
import type { AccessLogEntry, AccessLogTicketLabels } from "@/types/access-log";

const CSV_HEADERS = ["Time (US Central)", "Person", "What happened", "IP address", "Type", "Outcome", "Method", "Path", "User agent", "Details"];

/** One CSV cell: quoted when it holds a comma, quote or line break; quotes doubled. */
function escapeCsvCell(cellValue: string): string {
  return /[",\r\n]/.test(cellValue) ? `"${cellValue.replace(/"/g, '""')}"` : cellValue;
}

/** The entries as CSV text for a report download (US-9.3 export). */
export function buildAccessLogCsv(accessLogRows: AccessLogEntry[], ticketLabels: AccessLogTicketLabels): string {
  const timeFormatter = new Intl.DateTimeFormat("en-US", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "America/Chicago",
  });

  const lines = accessLogRows.map((accessLogRow) =>
    [
      timeFormatter.format(new Date(accessLogRow.occurredAt)),
      accessLogRow.personName,
      describeAccessLogEntry(accessLogRow, ticketLabels),
      accessLogRow.ipAddress ?? "",
      ACCESS_LOG_SOURCE_LABELS[accessLogRow.source],
      accessLogRow.outcome,
      accessLogRow.method,
      accessLogRow.path,
      accessLogRow.userAgent,
      JSON.stringify(accessLogRow.details),
    ]
      .map(escapeCsvCell)
      .join(","),
  );

  return [CSV_HEADERS.join(","), ...lines].join("\r\n");
}
