"use client";

import { Info } from "lucide-react";
import { useEffect, useState } from "react";
import { getPastRecordNotes } from "@/api/meeting-artifacts";
import { useDataMode } from "@/components/data-mode-provider";
import MeetingDetailDialog from "@/components/meetings/meeting-detail-dialog";
import PastMeetingAttendance from "@/components/meetings/past-meeting-attendance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { showRequestErrorToast } from "@/lib/toast";
import type { PastRecordNotes } from "@/types/meeting-artifact";
import type { MeetingRecord } from "@/types/meeting-record";

type PastMeetingRecordListProps = {
  records: MeetingRecord[];
};

const DATE_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
};
const TIME_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit", timeZone: "America/Chicago" };

function formatRecordDate(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-US", DATE_FORMAT_OPTIONS);
}

function formatRecordTimeRange(startsAt: string, endsAt: string): string {
  const startLabel = new Date(startsAt).toLocaleTimeString("en-US", TIME_FORMAT_OPTIONS);
  const endLabel = new Date(endsAt).toLocaleTimeString("en-US", TIME_FORMAT_OPTIONS);
  return `${startLabel} – ${endLabel}`;
}

/** Past meeting dates, newest first, with each expected person and whether they marked attendance. */
export default function PastMeetingRecordList({ records }: PastMeetingRecordListProps) {
  const { dataMode } = useDataMode();

  const [liveNotes, setLiveNotes] = useState<Record<string, PastRecordNotes>>({});
  // Kept after the dialog closes so its content stays during the exit animation.
  const [openedRecord, setOpenedRecord] = useState<MeetingRecord | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  /** Sample records stand in for their own meetings; the past standups have sample notes. */
  function getNotes(record: MeetingRecord): PastRecordNotes | undefined {
    return dataMode === "live"
      ? liveNotes[record.id]
      : { meetingId: record.id, hasNotes: record.id.startsWith("standup-") };
  }

  function handleClickDetails(record: MeetingRecord) {
    setOpenedRecord(record);
    setIsDialogOpen(true);
  }

  useEffect(() => {
    if (dataMode !== "live") {
      return;
    }
    let isCancelled = false;
    getPastRecordNotes(records.map((record) => record.id))
      .then((notes) => {
        if (!isCancelled) {
          setLiveNotes(notes);
        }
      })
      .catch((loadError: unknown) => {
        if (!isCancelled) {
          showRequestErrorToast(loadError, "check which meetings have Read AI notes");
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [dataMode, records]);

  return (
    <>
      <ul className="divide-y border-t" aria-label="Past meetings">
        {records.map((record) => (
          <li key={record.id} className="flex flex-col gap-2 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-medium">{record.title}</h3>
                {getNotes(record)?.hasNotes && <Badge variant="secondary">Transcript ready</Badge>}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-sm text-muted-foreground tabular-nums">
                  {formatRecordDate(record.date)} · {formatRecordTimeRange(record.startsAt, record.endsAt)}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`Details for ${record.title}, ${formatRecordDate(record.date)}`}
                  onClick={() => handleClickDetails(record)}
                >
                  <Info aria-hidden />
                  Details
                </Button>
              </div>
            </div>
            <PastMeetingAttendance record={record} />
          </li>
        ))}
      </ul>

      {openedRecord && (
        <MeetingDetailDialog
          title={openedRecord.title}
          meetingId={getNotes(openedRecord)?.meetingId ?? null}
          date={openedRecord.date}
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          detailsContent={
            <div className="flex flex-col gap-3">
              <p className="text-sm tabular-nums">
                {formatRecordDate(openedRecord.date)} ·{" "}
                {formatRecordTimeRange(openedRecord.startsAt, openedRecord.endsAt)}
              </p>
              <PastMeetingAttendance record={openedRecord} />
            </div>
          }
        />
      )}
    </>
  );
}
