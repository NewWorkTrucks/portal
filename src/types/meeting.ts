import type { RequestErrorDescription } from "@/types/request-error";

/** One of the signed-in person's meetings. Says nothing about which calendar or tool it came from (US-2.3). */
export type Meeting = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  /** The video call link, when there is one. */
  joinUrl: string | null;
};

export type TodaysMeetingsResult =
  | { status: "ready"; meetings: Meeting[] }
  /** The portal has no meeting source set up, so nobody can connect yet. */
  | { status: "not-set-up" }
  /** This person hasn't connected their calendar, which isn't the same as having no meetings. */
  | { status: "not-connected" }
  /** The connection stopped working, for example because the person removed it at Google. */
  | { status: "reconnect-needed" };

export type TodaysMeetingsLoadState =
  | { status: "loading" }
  | TodaysMeetingsResult
  | { status: "error"; error: RequestErrorDescription };

export type MeetingTiming = "upcoming" | "now" | "ended";

export type ConnectCalendarPromptProps = {
  isReconnecting: boolean;
};

export type MeetingRowProps = {
  meeting: Meeting;
  timing: MeetingTiming;
};
