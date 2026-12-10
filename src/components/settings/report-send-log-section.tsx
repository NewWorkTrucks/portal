"use client";

import { useEffect, useState } from "react";
import { getReportSendLog } from "@/api/report-templates";
import { useDataMode } from "@/components/data-mode-provider";
import SettingsSection from "@/components/settings/settings-section";
import { REPORT_TEMPLATE_OPTIONS } from "@/constants/report-templates";
import type { ReportSendLogRow, ReportSendLogStatus } from "@/types/report-templates";

const SEND_LOG_LIMIT = 50;

const STATUS_LABELS: Record<ReportSendLogStatus, string> = {
  queued: "Waiting to send",
  sending: "Sending",
  sent: "Sent",
  failed: "Failed",
  skipped: "Not sent (too late)",
};

const STATUS_CLASSES: Record<ReportSendLogStatus, string> = {
  queued: "bg-muted text-muted-foreground",
  sending: "bg-muted text-muted-foreground",
  sent: "bg-primary/15 text-primary",
  failed: "bg-destructive/15 text-destructive",
  skipped: "bg-muted text-muted-foreground",
};

type ReportSendLogSectionProps = {
  /** Changes after a test send, so the log reloads and shows it. */
  refreshKey: number;
};

function getReportKindLabel(kind: string): string {
  return REPORT_TEMPLATE_OPTIONS.find((templateOption) => templateOption.key === kind)?.label ?? kind;
}

/** The latest report emails and what happened to each. */
export default function ReportSendLogSection({ refreshKey }: ReportSendLogSectionProps) {
  const { dataMode } = useDataMode();
  const [sendLogRows, setSendLogRows] = useState<ReportSendLogRow[]>([]);
  const [isLoadingSendLog, setIsLoadingSendLog] = useState(dataMode === "live");
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (dataMode !== "live") {
      return;
    }
    let isCancelled = false;
    getReportSendLog(SEND_LOG_LIMIT)
      .then((loadedRows) => {
        if (!isCancelled) {
          setSendLogRows(loadedRows);
          setLoadErrorMessage(null);
        }
      })
      .catch((loadError: Error) => {
        if (!isCancelled) {
          setLoadErrorMessage(`Couldn't load the send log: ${loadError.message}`);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingSendLog(false);
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [dataMode, refreshKey]);

  return (
    <SettingsSection
      title="Send log"
      description={`The latest ${SEND_LOG_LIMIT} report emails. Failed emails show the reason; ask an admin to check the SendGrid settings if they keep failing.`}
    >
      {isLoadingSendLog && <p className="text-sm text-muted-foreground">Loading the log…</p>}
      {loadErrorMessage && (
        <p role="alert" className="text-sm text-destructive">
          {loadErrorMessage}
        </p>
      )}
      {!isLoadingSendLog && !loadErrorMessage && sendLogRows.length === 0 && (
        <p className="text-sm text-muted-foreground">No report emails yet.</p>
      )}
      {!isLoadingSendLog && sendLogRows.length > 0 && (
        <ul className="flex flex-col divide-y">
          {sendLogRows.map((logRow) => (
            <li key={logRow.id} className="flex flex-col gap-1 py-2 text-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-medium">
                  {logRow.isTest ? "[Test] " : ""}
                  {logRow.subject || getReportKindLabel(logRow.kind)}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  To {logRow.recipientName} &lt;{logRow.recipientEmail}&gt; · {getReportKindLabel(logRow.kind)} ·{" "}
                  {new Date(logRow.createdAt).toLocaleString()}
                </span>
                {logRow.error && (
                  <details className="text-xs text-destructive">
                    <summary className="cursor-pointer">What went wrong</summary>
                    <p className="mt-1 whitespace-pre-wrap">{logRow.error}</p>
                  </details>
                )}
              </div>
              <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs ${STATUS_CLASSES[logRow.status]}`}>
                {STATUS_LABELS[logRow.status]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
