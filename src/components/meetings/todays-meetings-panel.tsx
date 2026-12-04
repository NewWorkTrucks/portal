"use client";

import { CalendarMinus, CalendarX2, History, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import DashboardLoadErrorPanel from "@/components/dashboard/dashboard-load-error";
import DashboardPanel from "@/components/dashboard/dashboard-panel";
import MeetingForm from "@/components/forms/meeting-form";
import MeetingList from "@/components/meetings/meeting-list";
import { usePortalFeatures } from "@/components/portal-features-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMeetings } from "@/hooks/use-meetings";
import { getCentralToday } from "@/lib/daily-tasks";
import { getMeetingFrom, getOccurrencesByDay } from "@/lib/meeting-schedule";
import MeetingPeopleDialog from "@/components/meetings/meeting-people-dialog";
import {
  formatMeetingDate,
  getInvitablePeople,
  getMeetingPeople,
  getMeetingAudienceOptions,
  getMeetingFormValues,
} from "@/lib/meetings";
import { showRequestErrorToast, showSuccessToast } from "@/lib/toast";
import type {
  Meeting,
  MeetingConfirmation,
  MeetingDialog,
  MeetingFields,
  MeetingOccurrence,
  TodaysMeetingsPanelProps,
} from "@/types/meeting";

const CLOCK_TICK_MS = 60_000;

/**
 * The signed-in person's own meetings (US-2.1): today's, then later ones in a collapsed list.
 * People add them here. Meetings never become cards (US-2.2).
 */
export default function TodaysMeetingsPanel({
  meetingChangeCount,
  onChangeMeetings,
  isSavingAttendance,
  onMarkAttended,
}: TodaysMeetingsPanelProps) {
  const { currentUser, currentBusiness, availableBusinesses, teamMembers } = useCurrentUser();
  const { isFeatureOn } = usePortalFeatures();
  const { loadState, reloadMeetings, addMeeting, changeMeeting, cancelMeeting, skipMeetingDate } =
    useMeetings(meetingChangeCount);

  // Read after mount: the clock can't be read while the page is prerendered.
  const [nowTimestamp, setNowTimestamp] = useState(0);
  const [openDialog, setOpenDialog] = useState<MeetingDialog | null>(null);
  const [confirmation, setConfirmation] = useState<MeetingConfirmation | null>(null);
  // Kept after the dialog closes, so its content stays during the exit animation.
  const [peopleOccurrence, setPeopleOccurrence] = useState<MeetingOccurrence | null>(null);
  const [isPeopleDialogOpen, setIsPeopleDialogOpen] = useState(false);

  const invitablePeople = useMemo(
    () => getInvitablePeople(teamMembers, currentUser, (businessId) => isFeatureOn("meetings", businessId)),
    [teamMembers, currentUser, isFeatureOn],
  );

  function handleShowPeople(occurrence: MeetingOccurrence) {
    setPeopleOccurrence(occurrence);
    setIsPeopleDialogOpen(true);
  }

  function closeDialog() {
    setOpenDialog(null);
  }

  function handleEditMeeting(meeting: Meeting) {
    // A repeating meeting is edited from today on, so earlier dates stay as they were.
    setOpenDialog({ kind: "edit", meeting: getMeetingFrom(meeting, getCentralToday()) });
  }

  async function handleSubmitMeeting(fields: MeetingFields) {
    if (!openDialog) {
      return;
    }
    const isAdding = openDialog.kind === "add";
    try {
      if (openDialog.kind === "add") {
        await addMeeting(fields);
      } else {
        await changeMeeting(openDialog.meeting.id, fields);
      }
      showSuccessToast(isAdding ? "Meeting added" : "Meeting updated");
      closeDialog();
      onChangeMeetings();
    } catch (saveError) {
      showRequestErrorToast(
        saveError,
        isAdding ? "add the meeting" : "change the meeting",
        "What you entered is still in the form.",
      );
    }
  }

  async function handleConfirm() {
    if (!confirmation) {
      return;
    }
    const { kind, occurrence } = confirmation;
    setConfirmation(null);
    try {
      if (kind === "skip") {
        await skipMeetingDate(occurrence.meeting.id, occurrence.date);
        showSuccessToast(`${formatMeetingDate(occurrence)} skipped`);
      } else {
        await cancelMeeting(occurrence.meeting.id);
        showSuccessToast("Meeting canceled");
      }
      onChangeMeetings();
    } catch (confirmError) {
      showRequestErrorToast(confirmError, kind === "skip" ? "skip that date" : "cancel the meeting");
    }
  }

  useEffect(() => {
    // Coming back to the tab picks up meetings other people added or changed.
    function handleWindowFocus() {
      setNowTimestamp(Date.now());
      reloadMeetings();
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock is browser-only
    setNowTimestamp(Date.now());
    const clockTimer = setInterval(() => setNowTimestamp(Date.now()), CLOCK_TICK_MS);
    window.addEventListener("focus", handleWindowFocus);
    return () => {
      clearInterval(clockTimer);
      window.removeEventListener("focus", handleWindowFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reloadMeetings only bumps a counter, so the first one keeps working
  }, []);

  if (loadState.status === "error") {
    return <DashboardLoadErrorPanel error={loadState.error} onRetry={reloadMeetings} />;
  }
  if (loadState.status === "loading" || nowTimestamp === 0) {
    return (
      <DashboardPanel title="Today's meetings">
        <p data-tour-loading className="text-sm text-muted-foreground">Loading your meetings…</p>
      </DashboardPanel>
    );
  }

  const { attendance } = loadState;
  const occurrencesByDay = getOccurrencesByDay(loadState.meetings, new Date(nowTimestamp));
  const isSkipping = confirmation?.kind === "skip";
  const isCancelingSeries = confirmation?.kind === "cancel" && Boolean(confirmation.occurrence.meeting.recurrence);

  return (
    <DashboardPanel
      tourTarget="dashboard-meetings"
      title="Today's meetings"
      description="Only meetings you're in. They're also to-dos in Daily Tasks on weekdays."
      action={
        <div className="flex flex-wrap gap-2">
          <Link href="/meetings" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <History aria-hidden />
            Past attendance
          </Link>
          <Button variant="outline" size="sm" onClick={() => setOpenDialog({ kind: "add" })}>
            <Plus aria-hidden />
            Add meeting
          </Button>
        </div>
      }
    >
      {occurrencesByDay.today.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarX2 aria-hidden className="size-4 shrink-0" />
          No meetings today.
        </p>
      ) : (
        <MeetingList
          occurrences={occurrencesByDay.today}
          attendance={attendance}
          nowTimestamp={nowTimestamp}
          isDateShown={false}
          onEdit={handleEditMeeting}
          onConfirm={setConfirmation}
          onShowPeople={handleShowPeople}
          isSavingAttendance={isSavingAttendance}
          onMarkAttended={onMarkAttended}
        />
      )}

      {occurrencesByDay.later.length > 0 && (
        <details className="text-sm">
          <summary className="mb-2 w-fit cursor-pointer rounded text-muted-foreground select-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            Later ({occurrencesByDay.later.length})
          </summary>
          <MeetingList
            occurrences={occurrencesByDay.later}
            attendance={attendance}
            nowTimestamp={nowTimestamp}
            isDateShown
            onEdit={handleEditMeeting}
            onConfirm={setConfirmation}
            onShowPeople={handleShowPeople}
            isSavingAttendance={isSavingAttendance}
            onMarkAttended={onMarkAttended}
          />
        </details>
      )}


      <Dialog open={openDialog !== null} onOpenChange={(isOpen) => !isOpen && closeDialog()}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          {openDialog && (
            <>
              <DialogHeader>
                <DialogTitle>{openDialog.kind === "add" ? "Add a meeting" : "Edit meeting"}</DialogTitle>
                <DialogDescription>
                  {openDialog.kind === "edit" && openDialog.meeting.recurrence
                    ? "This changes every date from today on, or from a later date if you choose one. "
                    : ""}
                  This doesn&rsquo;t change anyone&rsquo;s Google Calendar. Unless you add a calendar event link, each
                  person can use Add to Google Calendar in the meeting&rsquo;s menu.
                </DialogDescription>
              </DialogHeader>
              <MeetingForm
                initialValues={getMeetingFormValues(
                  openDialog.kind === "edit" ? openDialog.meeting : null,
                  invitablePeople,
                )}
                invitablePeople={invitablePeople}
                audienceOptions={getMeetingAudienceOptions(
                  currentUser,
                  currentBusiness,
                  availableBusinesses,
                  (businessId) => isFeatureOn("meetings", businessId),
                  openDialog.kind === "edit" ? openDialog.meeting : null,
                )}
                submitLabel={openDialog.kind === "add" ? "Add meeting" : "Save changes"}
                onSubmit={handleSubmitMeeting}
                onCancel={closeDialog}
              />
            </>
          )}
        </DialogContent>
      </Dialog>

      <MeetingPeopleDialog
        occurrence={peopleOccurrence}
        people={peopleOccurrence ? getMeetingPeople(peopleOccurrence.meeting, teamMembers) : []}
        attendance={attendance}
        nowTimestamp={nowTimestamp}
        isOpen={isPeopleDialogOpen}
        onOpenChange={setIsPeopleDialogOpen}
      />

      <AlertDialog open={confirmation !== null} onOpenChange={(isOpen) => !isOpen && setConfirmation(null)}>
        <AlertDialogContent>
          {confirmation && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {isSkipping
                    ? `Skip ${confirmation.occurrence.meeting.title} on ${formatMeetingDate(confirmation.occurrence)}?`
                    : `Cancel ${isCancelingSeries ? "every date of " : ""}${confirmation.occurrence.meeting.title}?`}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {isSkipping
                    ? "This removes only that date for everyone, so no one needs to mark that they attended. Other dates stay, and you can't bring the date back from the list. People aren't notified, and copies in Google Calendar stay there."
                    : "This removes it for everyone and can't be undone. Dates that already happened stay on the Meetings page with who attended. Daily Tasks from earlier days stay. People aren't notified, and copies in Google Calendar stay there."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{isSkipping ? "Keep date" : "Keep meeting"}</AlertDialogCancel>
                <AlertDialogAction
                  variant={isSkipping ? "default" : "destructive"}
                  onClick={() => void handleConfirm()}
                >
                  {isSkipping ? <CalendarMinus aria-hidden /> : <CalendarX2 aria-hidden />}
                  {isSkipping ? "Skip date" : isCancelingSeries ? "Cancel all dates" : "Cancel meeting"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </DashboardPanel>
  );
}
