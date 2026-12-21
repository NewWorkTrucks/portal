import type { ReactNode } from "react";
import type { KanbanRecurrenceRule } from "@/types/kanban-recurrence";
import type { RequestErrorDescription } from "@/types/request-error";
import type { TeamMember } from "@/types/team";

/**
 * Who a meeting includes besides its organizer. "business" and "team" are important meetings: they
 * include everyone in a business, or everyone there who is below the organizer in the reporting chain.
 */
export type MeetingAudience = "guests" | "business" | "team";

/** What the organizer fills in. Times are ISO timestamps. */
export type MeetingFields = {
  title: string;
  /** The first meeting. Its US Central date and time of day set the others when it repeats. */
  startsAt: string;
  endsAt: string;
  guestIds: string[];
  audience: MeetingAudience;
  /** Set only for an important meeting. */
  audienceBusinessId: string | null;
  /** The video call link, when there is one. */
  joinUrl: string | null;
  /** The meeting's event in Google Calendar or another calendar, when there is one. */
  eventUrl: string | null;
  /** The same rules as cards. Null when it happens once. */
  recurrence: KanbanRecurrenceRule | null;
};

/** A meeting, including all its dates. Says nothing about where it's stored, so another source can supply it (US-2.3). */
export type Meeting = MeetingFields & {
  id: string;
  organizerId: string;
  /** YYYY-MM-DD, US Central: dates of a repeating meeting that were skipped. */
  skippedDates: string[];
  /** The Google Calendar event this meeting was filled from, when the organizer linked one. */
  googleEventId?: string | null;
  /** Calendar guests who don't have a portal account. They're shown but not linked. */
  externalGuestEmails?: string[];
  /** Read AI has stored a summary or transcript for this meeting. */
  hasReadAiContent?: boolean;
};

/** A meeting on one date. */
export type MeetingOccurrence = {
  meeting: Meeting;
  /** YYYY-MM-DD, US Central. */
  date: string;
  startsAt: string;
  endsAt: string;
};

export type MeetingOccurrencesByDay = {
  today: MeetingOccurrence[];
  /** Only the next date after today for each meeting. */
  later: MeetingOccurrence[];
};

/** Someone who marked that they attended. Organizers see everyone's; other people see only their own. */
export type MeetingAttendance = {
  meetingId: string;
  userId: string;
  /** YYYY-MM-DD, US Central. */
  date: string;
};

export type MeetingsLoadState =
  | { status: "loading" }
  | { status: "ready"; meetings: Meeting[]; attendance: MeetingAttendance[] }
  | { status: "error"; error: RequestErrorDescription };

export type MeetingsState = {
  loadState: MeetingsLoadState;
  reloadMeetings: () => void;
  addMeeting: (fields: MeetingFields) => Promise<void>;
  changeMeeting: (meetingId: string, fields: MeetingFields) => Promise<void>;
  /** Cancels every date. */
  cancelMeeting: (meetingId: string) => Promise<void>;
  skipMeetingDate: (meetingId: string, date: string) => Promise<void>;
};

export type MeetingTiming = "upcoming" | "now" | "ended";

/** "guests", or an important meeting's audience and business, such as "team:<business id>". */
export type MeetingAudienceValue = "guests" | `${"business" | "team"}:${string}`;

export type MeetingAudienceOption = {
  value: MeetingAudienceValue;
  label: string;
};

/** Form inputs. The date and times are US Central: YYYY-MM-DD and HH:MM. */
export type MeetingFormValues = {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  recurrence: KanbanRecurrenceRule | null;
  audience: MeetingAudienceValue;
  guestIds: string[];
  joinUrl: string;
  eventUrl: string;
};

export type MeetingFormProps = {
  initialValues: MeetingFormValues;
  /** People the organizer can invite. */
  invitablePeople: TeamMember[];
  /** Who the meeting can be for. Only "guests" when the person can't create important meetings. */
  audienceOptions: MeetingAudienceOption[];
  submitLabel: string;
  onSubmit: (fields: MeetingFields) => Promise<void>;
  onCancel: () => void;
};

export type MeetingRecurrenceDialogProps = {
  meetingTitle: string;
  /** YYYY-MM-DD: the first meeting, where the repeat starts. */
  startDate: string;
  rule: KanbanRecurrenceRule | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSubmit: (rule: KanbanRecurrenceRule | null) => void;
};

export type AttendanceActions = {
  isSavingAttendance: boolean;
  /** Marks that the current person attended a meeting on a date (YYYY-MM-DD, US Central). Can't be undone. */
  onMarkAttended: (meetingId: string, date: string) => void;
};

export type AttendanceButtonProps = {
  meetingTitle: string;
  isAttended: boolean;
  isSaving: boolean;
  /** Called after the person confirms that they attended. */
  onConfirm: () => void;
};

export type TodaysMeetingsPanelProps = AttendanceActions & {
  /** Goes up when meetings or attendance change on the same page, to load the list again. */
  meetingChangeCount: number;
  /** Called after a change that can affect Daily Tasks. */
  onChangeMeetings: () => void;
};

/** Which meeting form is open: a new meeting, or changes to one. */
export type MeetingDialog = { kind: "add" } | { kind: "edit"; meeting: Meeting };

/** What the organizer is about to confirm. */
export type MeetingConfirmation = { kind: "cancel" | "skip"; occurrence: MeetingOccurrence };

export type MeetingActions = {
  /** Opens the list of people in the meeting. */
  onShowPeople: (occurrence: MeetingOccurrence) => void;
  onEdit: (meeting: Meeting) => void;
  onConfirm: (confirmation: MeetingConfirmation) => void;
};

export type MeetingListProps = MeetingActions & AttendanceActions & {
  occurrences: MeetingOccurrence[];
  attendance: MeetingAttendance[];
  nowTimestamp: number;
  /** Shown for meetings after today. */
  isDateShown: boolean;
};

export type AttendedAvatarProps = {
  name: string;
  isAttended: boolean;
};

export type MeetingPeopleDialogProps = {
  /** Kept after the dialog closes, so its content stays during the exit animation. */
  occurrence: MeetingOccurrence | null;
  /** The organizer first, then everyone else in the meeting. */
  people: TeamMember[];
  attendance: MeetingAttendance[];
  nowTimestamp: number;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

/** Who is in one meeting, as names, for the details panel. */
export type MeetingDetailsInfo = {
  organizerName: string;
  guestNames: string[];
  /** "Everyone in NWT" or "Your team in NWT". Null when the meeting is only guests. */
  audienceText: string | null;
};

export type MeetingDetailsPanelProps = {
  occurrence: MeetingOccurrence;
  details: MeetingDetailsInfo;
};

export type MeetingRowProps = MeetingActions & AttendanceActions & {
  occurrence: MeetingOccurrence;
  timing: MeetingTiming;
  isDateShown: boolean;
  /** Who organized the meeting, then everyone else in it. */
  people: ReactNode;
  /** How many people are in the meeting, shown beside its title. */
  peopleCount: number;
  isAttended: boolean;
  /** Today's meetings that have started. */
  canMarkAttended: boolean;
  /** Only the organizer can change, skip or cancel it. */
  isOrganizer: boolean;
  details: MeetingDetailsInfo;
};
