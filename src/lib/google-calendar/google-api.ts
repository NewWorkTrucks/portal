import { createHash } from "node:crypto";
import { createGoogleCalendarError } from "@/lib/google-calendar/errors";
import { addDaysToIsoDate } from "@/lib/daily-tasks";
import type { GoogleCalendarConfig, GoogleCalendarEvent, GoogleCalendarEventPage } from "@/types/google-calendar";

/** Read-only, and only calendars the person owns. The narrowest scope that includes meeting titles. */
export const GOOGLE_CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events.owned.readonly";

const AUTHORIZATION_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const EVENTS_URL = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
// Leaves out descriptions, guests' names and emails, and attachments.
const EVENT_FIELDS =
  "nextPageToken,items(id,summary,start/dateTime,end/dateTime,hangoutLink,conferenceData/entryPoints(entryPointType,uri),attendees(self,responseStatus))";
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_EVENT_PAGES = 10;

/** Server-only. Never logs or returns request bodies, since they hold tokens and the client secret. */
async function requestGoogle(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch {
    throw createGoogleCalendarError("google-calendar-unavailable", "Google didn't respond.");
  }
}

async function requestToken(config: GoogleCalendarConfig, grant: Record<string, string>) {
  const response = await requestGoogle(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, ...grant }),
  });
  const token = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    scope?: string;
    error?: string;
  };
  return { status: response.status, ...token };
}

export function buildAuthorizationUrl(
  config: GoogleCalendarConfig,
  connectRequest: { redirectUri: string; state: string; codeVerifier: string },
): string {
  const authorizationUrl = new URL(AUTHORIZATION_URL);
  authorizationUrl.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: connectRequest.redirectUri,
    response_type: "code",
    scope: GOOGLE_CALENDAR_SCOPE,
    state: connectRequest.state,
    code_challenge: createHash("sha256").update(connectRequest.codeVerifier).digest("base64url"),
    code_challenge_method: "S256",
    // Asking for consent each time makes Google send a refresh token on reconnects too.
    access_type: "offline",
    prompt: "consent",
  }).toString();
  return authorizationUrl.toString();
}

/** Swaps the one-time code for tokens. `refreshToken` is null if the person didn't allow calendar access. */
export async function exchangeAuthorizationCode(
  config: GoogleCalendarConfig,
  exchange: { code: string; codeVerifier: string; redirectUri: string },
): Promise<{ refreshToken: string | null }> {
  const token = await requestToken(config, {
    grant_type: "authorization_code",
    code: exchange.code,
    code_verifier: exchange.codeVerifier,
    redirect_uri: exchange.redirectUri,
  });
  if (!token.access_token) {
    throw createGoogleCalendarError(
      "google-calendar-refused",
      `Google refused the connection: HTTP ${token.status} ${token.error ?? ""}`.trim(),
    );
  }
  // People can untick a permission on Google's page and still continue.
  if (!token.scope?.split(" ").includes(GOOGLE_CALENDAR_SCOPE)) {
    return { refreshToken: null };
  }
  if (!token.refresh_token) {
    throw createGoogleCalendarError("google-calendar-refused", "Google didn't send a refresh token.");
  }
  return { refreshToken: token.refresh_token };
}

/** A one-hour access token, or null when Google has ended the connection and the person must reconnect. */
export async function getAccessToken(config: GoogleCalendarConfig, refreshToken: string): Promise<string | null> {
  const token = await requestToken(config, { grant_type: "refresh_token", refresh_token: refreshToken });
  if (token.access_token) {
    return token.access_token;
  }
  if (token.error === "invalid_grant") {
    return null;
  }
  const isTemporary = token.status === 429 || token.status >= 500;
  throw createGoogleCalendarError(
    isTemporary ? "google-calendar-unavailable" : "google-calendar-refused",
    `Google refused to refresh access: HTTP ${token.status} ${token.error ?? ""}`.trim(),
  );
}

/** True when Google removed the portal's access, or it was already gone. */
export async function revokeAccess(refreshToken: string): Promise<boolean> {
  try {
    const response = await requestGoogle(REVOKE_URL, {
      method: "POST",
      body: new URLSearchParams({ token: refreshToken }),
    });
    if (response.ok) {
      return true;
    }
    const { error } = (await response.json().catch(() => ({}))) as { error?: string };
    return error === "invalid_token";
  } catch {
    return false;
  }
}

/**
 * Events on the person's main calendar around a US Central day, or null when Google no longer
 * accepts the access token. It covers both the CST and CDT versions of the day, so the caller must
 * keep only that day's events.
 */
export async function listEventsAroundDay(accessToken: string, day: string): Promise<GoogleCalendarEvent[] | null> {
  const events: GoogleCalendarEvent[] = [];
  let pageToken: string | undefined;
  for (let pageNumber = 0; pageNumber < MAX_EVENT_PAGES; pageNumber += 1) {
    const eventsUrl = new URL(EVENTS_URL);
    eventsUrl.search = new URLSearchParams({
      timeMin: `${day}T00:00:00-05:00`,
      timeMax: `${addDaysToIsoDate(day, 1)}T00:00:00-06:00`,
      // Turns each repeat of a recurring meeting into its own event.
      singleEvents: "true",
      orderBy: "startTime",
      // Leaves out focus time, out of office, working location and birthdays.
      eventTypes: "default",
      fields: EVENT_FIELDS,
      ...(pageToken && { pageToken }),
    }).toString();

    const response = await requestGoogle(eventsUrl.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (response.status === 401) {
      return null;
    }
    if (!response.ok) {
      throw await createEventsError(response);
    }
    const eventPage = (await response.json()) as GoogleCalendarEventPage;
    events.push(...(eventPage.items ?? []));
    // A page can be short, or even empty, when more pages follow.
    pageToken = eventPage.nextPageToken;
    if (!pageToken) {
      return events;
    }
  }
  // Showing a partial list would hide meetings.
  throw createGoogleCalendarError("google-calendar-unavailable", "Google sent too many pages of events.");
}

async function createEventsError(response: Response) {
  const errorBody = (await response.json().catch(() => ({}))) as {
    error?: { errors?: { reason?: string }[] };
  };
  const reason = errorBody.error?.errors?.[0]?.reason ?? "";
  const isTemporary = response.status === 429 || response.status >= 500 || /ratelimitexceeded/i.test(reason);
  return createGoogleCalendarError(
    isTemporary ? "google-calendar-unavailable" : "google-calendar-refused",
    `Google Calendar returned HTTP ${response.status} ${reason}`.trim(),
  );
}
