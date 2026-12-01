import type { RequestErrorDescription } from "@/types/request-error";
import type { TeamMember } from "@/types/team";

/** What the organizer fills in. Times are ISO timestamps. */
export type MeetingFields = {
  title: string;
  startsAt: string;
  endsAt: string;
  guestIds: string[];
  /** The video call link, when there is one. */
  joinUrl: string | null;
};

/** One meeting. Says nothing about where it's stored, so another source can supply it too (US-2.3). */
export type Meeting = MeetingFields & {
  id: string;
  organizerId: string;
};

/** Today's meetings, and the ones after today. */
export type MeetingsByDay = {
  today: Meeting[];
  later: Meeting[];
};

export type MeetingsLoadState =
  | { status: "loading" }
  | { status: "ready"; meetings: Meeting[] }
  | { status: "error"; error: RequestErrorDescription };

export type MeetingsState = {
  loadState: MeetingsLoadState;
  reloadMeetings: () => void;
  addMeeting: (fields: MeetingFields) => Promise<void>;
  changeMeeting: (meetingId: string, fields: MeetingFields) => Promise<void>;
  cancelMeeting: (meetingId: string) => Promise<void>;
};

export type MeetingTiming = "upcoming" | "now" | "ended";

/** Form inputs. The date and times are US Central: YYYY-MM-DD and HH:MM. */
export type MeetingFormValues = {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  guestIds: string[];
  joinUrl: string;
};

export type MeetingFormProps = {
  initialValues: MeetingFormValues;
  /** People the organizer can invite. */
  invitablePeople: TeamMember[];
  submitLabel: string;
  onSubmit: (fields: MeetingFields) => Promise<void>;
  onCancel: () => void;
};

/** Which meeting form is open: a new meeting, or changes to one. */
export type MeetingDialog = { kind: "add" } | { kind: "edit"; meeting: Meeting };

export type MeetingListProps = {
  meetings: Meeting[];
  nowTimestamp: number;
  /** Shown for meetings after today. */
  isDateShown: boolean;
  onEdit: (meeting: Meeting) => void;
  onCancelMeeting: (meeting: Meeting) => void;
};

export type MeetingRowProps = {
  meeting: Meeting;
  timing: MeetingTiming;
  isDateShown: boolean;
  /** Everyone in the meeting, organizer first. */
  peopleNames: string[];
  /** Only the organizer can change or cancel it. */
  isOrganizer: boolean;
  onEdit: (meeting: Meeting) => void;
  onCancelMeeting: (meeting: Meeting) => void;
};
