/** Must match the parameter the Google Calendar routes add when they send the person to the dashboard. */
export const CALENDAR_OUTCOME_PARAM = "calendar";

/** What to show for each GoogleCalendarConnectOutcome other than "connected". Keyed by string because it comes from the URL. */
export const CALENDAR_CONNECT_FAILURES: Partial<Record<string, { title: string; description: string }>> = {
  cancelled: {
    title: "Google Calendar wasn't connected",
    description: "Access wasn't allowed on Google's page. To show your meetings, choose Connect Google Calendar again.",
  },
  "permission-missing": {
    title: "Google Calendar permission is missing",
    description: "Connect again and leave the calendar permission ticked on Google's page.",
  },
  "not-set-up": {
    title: "Google Calendar isn't set up",
    description: "The portal's Google Calendar settings are missing. Ask the development lead to check them.",
  },
  failed: {
    title: "Google Calendar wasn't connected",
    description:
      "The attempt may have expired, or the portal couldn't finish it. Connect again; if it keeps happening, ask the development lead to check the server logs.",
  },
};
