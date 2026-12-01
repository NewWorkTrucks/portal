"use client";

import { CalendarX2, Plus } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMeetings } from "@/hooks/use-meetings";
import { getInvitablePeople, getMeetingFormValues, splitMeetingsByDay } from "@/lib/meetings";
import { showRequestErrorToast, showSuccessToast } from "@/lib/toast";
import type { Meeting, MeetingDialog, MeetingFields } from "@/types/meeting";

const CLOCK_TICK_MS = 60_000;

/**
 * The signed-in person's own meetings (US-2.1): today's, then later ones in a collapsed list.
 * People add them here. Meetings never become cards (US-2.2).
 */
export default function TodaysMeetingsPanel() {
  const { currentUser, teamMembers } = useCurrentUser();
  const { isFeatureOn } = usePortalFeatures();
  const { loadState, reloadMeetings, addMeeting, changeMeeting, cancelMeeting } = useMeetings();

  // Read after mount: the clock can't be read while the page is prerendered.
  const [nowTimestamp, setNowTimestamp] = useState(0);
  const [openDialog, setOpenDialog] = useState<MeetingDialog | null>(null);
  const [meetingToCancel, setMeetingToCancel] = useState<Meeting | null>(null);

  const invitablePeople = useMemo(
    () => getInvitablePeople(teamMembers, currentUser, (businessId) => isFeatureOn("meetings", businessId)),
    [teamMembers, currentUser, isFeatureOn],
  );

  function closeDialog() {
    setOpenDialog(null);
  }

  function handleEditMeeting(meeting: Meeting) {
    setOpenDialog({ kind: "edit", meeting });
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
    } catch (saveError) {
      showRequestErrorToast(
        saveError,
        isAdding ? "add the meeting" : "change the meeting",
        "What you entered is still in the form.",
      );
    }
  }

  async function handleConfirmCancelMeeting() {
    if (!meetingToCancel) {
      return;
    }
    const meetingId = meetingToCancel.id;
    setMeetingToCancel(null);
    try {
      await cancelMeeting(meetingId);
      showSuccessToast("Meeting canceled");
    } catch (cancelError) {
      showRequestErrorToast(cancelError, "cancel the meeting");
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
        <p className="text-sm text-muted-foreground">Loading your meetings…</p>
      </DashboardPanel>
    );
  }

  const meetingsByDay = splitMeetingsByDay(loadState.meetings, new Date(nowTimestamp));

  return (
    <DashboardPanel title="Today's meetings" description="Only meetings you organize or are invited to.">
      {meetingsByDay.today.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarX2 aria-hidden className="size-4 shrink-0" />
          No meetings today.
        </p>
      ) : (
        <MeetingList
          meetings={meetingsByDay.today}
          nowTimestamp={nowTimestamp}
          isDateShown={false}
          onEdit={handleEditMeeting}
          onCancelMeeting={setMeetingToCancel}
        />
      )}

      {meetingsByDay.later.length > 0 && (
        <details className="text-sm">
          <summary className="mb-2 w-fit cursor-pointer rounded text-muted-foreground select-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            Later ({meetingsByDay.later.length})
          </summary>
          <MeetingList
            meetings={meetingsByDay.later}
            nowTimestamp={nowTimestamp}
            isDateShown
            onEdit={handleEditMeeting}
            onCancelMeeting={setMeetingToCancel}
          />
        </details>
      )}

      <Button variant="outline" className="w-fit" onClick={() => setOpenDialog({ kind: "add" })}>
        <Plus aria-hidden />
        Add meeting
      </Button>

      <Dialog open={openDialog !== null} onOpenChange={(isOpen) => !isOpen && closeDialog()}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          {openDialog && (
            <>
              <DialogHeader>
                <DialogTitle>{openDialog.kind === "add" ? "Add a meeting" : "Edit meeting"}</DialogTitle>
                <DialogDescription>
                  This doesn&rsquo;t change anyone&rsquo;s Google Calendar. After you save, each person can use Add to
                  Google Calendar in the meeting&rsquo;s menu.
                </DialogDescription>
              </DialogHeader>
              <MeetingForm
                initialValues={getMeetingFormValues(
                  openDialog.kind === "edit" ? openDialog.meeting : null,
                  invitablePeople,
                )}
                invitablePeople={invitablePeople}
                submitLabel={openDialog.kind === "add" ? "Add meeting" : "Save changes"}
                onSubmit={handleSubmitMeeting}
                onCancel={closeDialog}
              />
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={meetingToCancel !== null}
        onOpenChange={(isOpen) => !isOpen && setMeetingToCancel(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel {meetingToCancel?.title}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes it from the portal for everyone and can&rsquo;t be undone. Guests aren&rsquo;t notified, and
              copies in Google Calendar stay there.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep meeting</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => void handleConfirmCancelMeeting()}>
              <CalendarX2 aria-hidden />
              Cancel meeting
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardPanel>
  );
}
