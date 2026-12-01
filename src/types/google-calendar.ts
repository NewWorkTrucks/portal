/** Server-only settings. The client secret and token key never reach the browser. */
export type GoogleCalendarConfig = {
  clientId: string;
  clientSecret: string;
  /** 32 bytes, for AES-256-GCM. */
  tokenKey: Buffer;
  supabaseUrl: string;
  supabaseSecretKey: string;
};

/** Error codes the calendar routes send to the browser, explained by describeRequestError. */
export type GoogleCalendarErrorCode =
  | "not-signed-in"
  | "google-calendar-unavailable"
  | "google-calendar-refused"
  | "google-calendar-not-set-up"
  | "google-calendar-storage-failed";

/** Where the Google sign-in ended up, passed back to the dashboard in the URL. */
export type GoogleCalendarConnectOutcome =
  | "connected"
  | "cancelled"
  | "permission-missing"
  | "not-set-up"
  | "failed";

/** What's kept in a short-lived cookie while the person is on Google's page. */
export type GoogleCalendarConnectAttempt = {
  state: string;
  codeVerifier: string;
  userId: string;
};

export type GoogleCalendarEventTime = {
  /** Set for timed events; all-day events have only a date. */
  dateTime?: string;
};

/** The only event fields the portal asks Google for. */
export type GoogleCalendarEvent = {
  id: string;
  summary?: string;
  start?: GoogleCalendarEventTime;
  end?: GoogleCalendarEventTime;
  hangoutLink?: string;
  conferenceData?: { entryPoints?: { entryPointType?: string; uri?: string }[] };
  attendees?: { self?: boolean; responseStatus?: string }[];
};

export type GoogleCalendarEventPage = {
  items?: GoogleCalendarEvent[];
  nextPageToken?: string;
};

export type DisconnectCalendarResult = {
  /** False when Google couldn't confirm it removed the portal's access. The saved token is deleted either way. */
  isRevokedAtGoogle: boolean;
};
