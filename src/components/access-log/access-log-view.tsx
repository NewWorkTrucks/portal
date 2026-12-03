"use client";

import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useEffect, useState } from "react";
import { LIVE_ACCESS_LOG_READER } from "@/api/access-log";
import AccessLogSessionRow from "@/components/access-log/access-log-session-row";
import { useDataMode } from "@/components/data-mode-provider";
import AccessLogFilterForm from "@/components/forms/access-log-filter-form";
import { Button } from "@/components/ui/button";
import { ACCESS_LOG_EXPORT_BATCH_SIZE, ACCESS_LOG_SESSIONS_PER_PAGE } from "@/constants/access-log";
import { MOCK_ACCESS_LOG_READER } from "@/data/mock-access-log";
import { useRecordActivity } from "@/hooks/use-record-activity";
import { buildAccessLogCsv } from "@/lib/access-log-csv";
import { getTodayIsoDate } from "@/lib/kanban";
import { showRequestErrorToast } from "@/lib/toast";
import type { AccessLogEntry, AccessLogFilterValues, AccessLogSessionPage } from "@/types/access-log";

// The newest 7 calendar days, today included.
const DEFAULT_RANGE_DAY_COUNT = 6;

const EMPTY_SESSION_PAGE: AccessLogSessionPage = { sessionCount: 0, entryCount: 0, sessions: [] };

/** A YYYY-MM-DD date moved by a number of days. */
function shiftIsoDate(isoDate: string, dayCount: number): string {
  const shiftedDate = new Date(`${isoDate}T00:00:00Z`);
  shiftedDate.setUTCDate(shiftedDate.getUTCDate() + dayCount);
  return shiftedDate.toISOString().slice(0, 10);
}

function createDefaultFilterValues(): AccessLogFilterValues {
  const todayIsoDate = getTodayIsoDate();
  return { fromDate: shiftIsoDate(todayIsoDate, -DEFAULT_RANGE_DAY_COUNT), toDate: todayIsoDate, people: [], type: "" };
}

/**
 * Access log (US-9.3): who used the portal, grouped into sessions, 100 to a page, with filters and a
 * CSV download of every matching entry.
 */
export default function AccessLogView() {
  const { dataMode } = useDataMode();
  const recordActivity = useRecordActivity();

  const [filterValues, setFilterValues] = useState<AccessLogFilterValues>(createDefaultFilterValues);
  const [pageNumber, setPageNumber] = useState(1);
  // Goes up with every "Show activity", so asking again loads again.
  const [requestCount, setRequestCount] = useState(0);
  // The result for the request it was loaded for; a request that hasn't loaded yet counts as loading.
  const [loadedResult, setLoadedResult] = useState<{ requestKey: string; page: AccessLogSessionPage } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Mock mode shows the sample log and never calls the database.
  const reader = dataMode === "mock" ? MOCK_ACCESS_LOG_READER : LIVE_ACCESS_LOG_READER;
  const requestKey = `${dataMode}|${requestCount}|${pageNumber}`;
  const isLoading = loadedResult?.requestKey !== requestKey;
  const sessionPage = isLoading ? EMPTY_SESSION_PAGE : loadedResult.page;
  const firstShownNumber = (pageNumber - 1) * ACCESS_LOG_SESSIONS_PER_PAGE + 1;
  const lastShownNumber = firstShownNumber + sessionPage.sessions.length - 1;

  useEffect(() => {
    let isCancelled = false;
    reader
      .getSessions(filterValues, pageNumber)
      .then((loadedPage) => {
        if (!isCancelled) {
          setLoadedResult({ requestKey, page: loadedPage });
        }
      })
      .catch((loadError: unknown) => {
        if (!isCancelled) {
          setLoadedResult({ requestKey, page: EMPTY_SESSION_PAGE });
          showRequestErrorToast(loadError, "load the access log");
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [reader, filterValues, pageNumber, requestKey]);

  function handleSubmitFilterForm(nextFilterValues: AccessLogFilterValues) {
    setFilterValues(nextFilterValues);
    setPageNumber(1);
    setRequestCount((currentCount) => currentCount + 1);
  }

  async function handleClickExportCsv() {
    setIsExporting(true);
    try {
      const allEntries: AccessLogEntry[] = [];
      let batch: AccessLogEntry[];
      do {
        batch = await reader.getEntries(filterValues, {
          before: allEntries[allEntries.length - 1],
          limit: ACCESS_LOG_EXPORT_BATCH_SIZE,
        });
        allEntries.push(...batch);
      } while (batch.length === ACCESS_LOG_EXPORT_BATCH_SIZE);

      // The download still goes ahead without ticket numbers.
      const ticketLabels = await reader.getTicketLabels(allEntries).catch((lookupError: unknown) => {
        showRequestErrorToast(lookupError, "add ticket numbers to the download");
        return {};
      });
      const csvBlob = new Blob([buildAccessLogCsv(allEntries, ticketLabels)], { type: "text/csv;charset=utf-8" });
      const downloadUrl = URL.createObjectURL(csvBlob);
      const downloadLink = document.createElement("a");
      downloadLink.href = downloadUrl;
      downloadLink.download = `access-log-${filterValues.fromDate}-to-${filterValues.toDate}.csv`;
      downloadLink.click();
      URL.revokeObjectURL(downloadUrl);
      void recordActivity("export-access-log");
    } catch (exportError) {
      showRequestErrorToast(exportError, "export the access log");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold">Access log</h1>
          <p className="text-sm text-muted-foreground">
            Who used the portal, what they saved or opened, and from where. Opens on the last 7 days (US Central).
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="shrink-0"
          onClick={() => void handleClickExportCsv()}
          disabled={isLoading || isExporting || sessionPage.entryCount === 0}
        >
          <Download aria-hidden />
          {isExporting ? "Exporting…" : "Export CSV"}
        </Button>
      </header>

      <AccessLogFilterForm initialValues={filterValues} loadPeople={reader.getPeople} onSubmit={handleSubmitFilterForm} />

      <p role="status" className="text-sm text-muted-foreground">
        {isLoading
          ? "Loading…"
          : `${sessionPage.sessionCount} ${sessionPage.sessionCount === 1 ? "session" : "sessions"} · ${sessionPage.entryCount} ${sessionPage.entryCount === 1 ? "entry" : "entries"}`}
      </p>

      {!isLoading && sessionPage.sessions.length === 0 ? (
        <p className="text-sm text-muted-foreground">No activity matches these filters.</p>
      ) : (
        <ul className="border-t" aria-label="Sessions">
          {sessionPage.sessions.map((session) => (
            <AccessLogSessionRow
              key={`${requestKey}-${session.firstId}`}
              session={session}
              filters={filterValues}
              reader={reader}
            />
          ))}
        </ul>
      )}

      {sessionPage.sessionCount > ACCESS_LOG_SESSIONS_PER_PAGE && (
        <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">
            {firstShownNumber}–{lastShownNumber} of {sessionPage.sessionCount} sessions
          </span>
          <span className="flex gap-2">
            <Button type="button" variant="outline" disabled={pageNumber === 1} onClick={() => setPageNumber(pageNumber - 1)}>
              <ChevronLeft aria-hidden />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={lastShownNumber >= sessionPage.sessionCount}
              onClick={() => setPageNumber(pageNumber + 1)}
            >
              Next
              <ChevronRight aria-hidden />
            </Button>
          </span>
        </nav>
      )}
    </section>
  );
}
