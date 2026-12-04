"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getMeetingAttendanceTotals, getPastMeetingRecords } from "@/api/meeting-records";
import { useCurrentUser } from "@/components/current-user-provider";
import DashboardLoadErrorPanel from "@/components/dashboard/dashboard-load-error";
import { useDataMode } from "@/components/data-mode-provider";
import PastAttendanceTotalsList from "@/components/meetings/past-attendance-totals-list";
import PastMeetingRecordList from "@/components/meetings/past-meeting-record-list";
import PastMeetingsFilters from "@/components/meetings/past-meetings-filters";
import PageTour from "@/components/tour/page-tour";
import PageTourButton from "@/components/tour/page-tour-button";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getMockMeetingAttendanceTotals, getMockPastMeetingRecords } from "@/data/mock-meeting-records";
import { addDaysToIsoDate, getCentralToday } from "@/lib/daily-tasks";
import { describeRequestError } from "@/lib/request-error";
import { showRequestErrorToast } from "@/lib/toast";
import type { RequestErrorDescription } from "@/types/request-error";
import type {
  MeetingAttendanceTotal,
  MeetingRecordFilters,
  MeetingRecordPage,
} from "@/types/meeting-record";

const RECORDS_PER_PAGE = 100;
// The newest 30 calendar days, today included.
const DEFAULT_RANGE_DAY_COUNT = 29;
const EMPTY_RECORD_PAGE: MeetingRecordPage = { total: 0, records: [] };

type PastMeetingsTab = "meetings" | "people";

type LoadedRecords = { requestKey: string; page: MeetingRecordPage };
type LoadedTotals = { requestKey: string; totals: MeetingAttendanceTotal[] };

function createDefaultFilters(): MeetingRecordFilters {
  const todayIsoDate = getCentralToday();
  return { fromDate: addDaysToIsoDate(todayIsoDate, -DEFAULT_RANGE_DAY_COUNT), toDate: todayIsoDate, personIds: [] };
}

/**
 * Past meetings (feature 4): every past date of a meeting, kept permanently, with who was expected and
 * who marked attendance. The People tab totals each person's attendance for the same range.
 */
export default function PastMeetingsView() {
  const { dataMode } = useDataMode();
  const { currentUser, teamMembers } = useCurrentUser();

  const [activeTab, setActiveTab] = useState<PastMeetingsTab>("meetings");
  const [filters, setFilters] = useState<MeetingRecordFilters>(createDefaultFilters);
  const [pageNumber, setPageNumber] = useState(1);
  // Goes up with "Try again", so a failed load can be retried.
  const [reloadCount, setReloadCount] = useState(0);
  const [loadedRecords, setLoadedRecords] = useState<LoadedRecords | null>(null);
  const [loadedTotals, setLoadedTotals] = useState<LoadedTotals | null>(null);
  const [recordsError, setRecordsError] = useState<RequestErrorDescription | null>(null);
  const [totalsError, setTotalsError] = useState<RequestErrorDescription | null>(null);

  const isMock = dataMode === "mock";
  // Changes with the viewer, the range, the page or a retry. Person filter is left out of totals.
  const recordsRequestKey = `${dataMode}|${currentUser.id}|${filters.fromDate}|${filters.toDate}|${filters.personIds.join(",")}|${pageNumber}|${reloadCount}`;
  const totalsRequestKey = `${dataMode}|${currentUser.id}|${filters.fromDate}|${filters.toDate}|${reloadCount}`;
  const isLoadingRecords = loadedRecords?.requestKey !== recordsRequestKey;
  const isLoadingTotals = loadedTotals?.requestKey !== totalsRequestKey;
  const recordPage = isLoadingRecords || recordsError ? EMPTY_RECORD_PAGE : (loadedRecords?.page ?? EMPTY_RECORD_PAGE);
  const pageCount = Math.max(1, Math.ceil(recordPage.total / RECORDS_PER_PAGE));

  const shownTotals = useMemo(() => {
    const allTotals = loadedTotals?.totals ?? [];
    return filters.personIds.length === 0
      ? allTotals
      : allTotals.filter((total) => filters.personIds.includes(total.personId));
  }, [loadedTotals, filters.personIds]);

  useEffect(() => {
    let isCancelled = false;
    const loadRecords = isMock
      ? Promise.resolve(getMockPastMeetingRecords(currentUser, filters, (pageNumber - 1) * RECORDS_PER_PAGE, RECORDS_PER_PAGE))
      : getPastMeetingRecords(filters, (pageNumber - 1) * RECORDS_PER_PAGE, RECORDS_PER_PAGE);
    loadRecords
      .then((loadedPage) => {
        if (!isCancelled) {
          setRecordsError(null);
          setLoadedRecords({ requestKey: recordsRequestKey, page: loadedPage });
        }
      })
      .catch((loadError: unknown) => {
        if (!isCancelled) {
          setRecordsError(describeRequestError(loadError, "load past meetings"));
          setLoadedRecords({ requestKey: recordsRequestKey, page: EMPTY_RECORD_PAGE });
          showRequestErrorToast(loadError, "load past meetings");
        }
      });
    return () => {
      isCancelled = true;
    };
    // The request key covers every input the load reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filters and currentUser are captured through recordsRequestKey
  }, [recordsRequestKey, isMock]);

  useEffect(() => {
    let isCancelled = false;
    const loadTotals = isMock
      ? Promise.resolve(getMockMeetingAttendanceTotals(currentUser, filters))
      : getMeetingAttendanceTotals(filters.fromDate, filters.toDate);
    loadTotals
      .then((loadedTotalRows) => {
        if (!isCancelled) {
          setTotalsError(null);
          setLoadedTotals({ requestKey: totalsRequestKey, totals: loadedTotalRows });
        }
      })
      .catch((loadError: unknown) => {
        if (!isCancelled) {
          setTotalsError(describeRequestError(loadError, "load attendance totals"));
          setLoadedTotals({ requestKey: totalsRequestKey, totals: [] });
          showRequestErrorToast(loadError, "load attendance totals");
        }
      });
    return () => {
      isCancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filters and currentUser are captured through totalsRequestKey
  }, [totalsRequestKey, isMock]);

  function handleChangeFilters(nextFilters: MeetingRecordFilters) {
    setFilters(nextFilters);
    setPageNumber(1);
  }

  function handleRetry() {
    setReloadCount((currentCount) => currentCount + 1);
  }

  const firstShownNumber = recordPage.total === 0 ? 0 : (pageNumber - 1) * RECORDS_PER_PAGE + 1;
  const lastShownNumber = firstShownNumber === 0 ? 0 : firstShownNumber + recordPage.records.length - 1;

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4">
      <PageTour page="meetings" />
      <header className="flex flex-col gap-1">
        <div className="flex items-center gap-1">
          <h1 className="text-xl font-semibold">Meetings</h1>
          <PageTourButton page="meetings" />
        </div>
        <p className="text-sm text-muted-foreground">
          Past meeting dates and who attended. These are kept permanently. Opens on the last 30 days (US Central).
        </p>
      </header>

      <Tabs value={activeTab} onValueChange={(nextTab) => setActiveTab(nextTab as PastMeetingsTab)}>
        <TabsList data-tour="meetings-tabs" className="w-fit">
          <TabsTrigger value="meetings">Meetings</TabsTrigger>
          <TabsTrigger value="people">People</TabsTrigger>
        </TabsList>

        <div data-tour="meetings-filters">
          <PastMeetingsFilters filters={filters} teamMembers={teamMembers} onChange={handleChangeFilters} />
        </div>

        {activeTab === "meetings" && (
          <div data-tour="meetings-records" className="flex flex-col gap-4">
            {recordsError ? (
              <DashboardLoadErrorPanel error={recordsError} onRetry={handleRetry} />
            ) : (
              <>
                <p role="status" data-tour-loading={isLoadingRecords || undefined} className="text-sm text-muted-foreground">
                  {isLoadingRecords
                    ? "Loading…"
                    : `${recordPage.total} ${recordPage.total === 1 ? "meeting date" : "meeting dates"}`}
                </p>
                {!isLoadingRecords && recordPage.records.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No past meetings match these filters.</p>
                ) : (
                  <PastMeetingRecordList records={recordPage.records} />
                )}
                {recordPage.total > RECORDS_PER_PAGE && (
                  <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {firstShownNumber}–{lastShownNumber} of {recordPage.total}
                    </span>
                    <span className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={pageNumber === 1}
                        onClick={() => setPageNumber(pageNumber - 1)}
                      >
                        <ChevronLeft aria-hidden />
                        Previous
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={pageNumber >= pageCount}
                        onClick={() => setPageNumber(pageNumber + 1)}
                      >
                        Next
                        <ChevronRight aria-hidden />
                      </Button>
                    </span>
                  </nav>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === "people" && (
          <div className="flex flex-col gap-4">
            {totalsError ? (
              <DashboardLoadErrorPanel error={totalsError} onRetry={handleRetry} />
            ) : isLoadingTotals ? (
              <p role="status" className="text-sm text-muted-foreground">
                Loading…
              </p>
            ) : shownTotals.length === 0 ? (
              <p className="text-sm text-muted-foreground">No attendance matches these filters.</p>
            ) : (
              <PastAttendanceTotalsList totals={shownTotals} />
            )}
          </div>
        )}
      </Tabs>
    </section>
  );
}
