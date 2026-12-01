import { createGoogleCalendarError, getErrorCode } from "@/lib/google-calendar/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";
import { getSupabaseConfig } from "@/lib/supabase/config";
import type { GoogleCalendarConnectAttempt } from "@/types/google-calendar";

/** The "__Host-" prefix stops other nwtos.com sites from setting this cookie. */
export const CONNECT_ATTEMPT_COOKIE = "__Host-ffl-google-calendar";
export const CONNECT_ATTEMPT_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  // Lax, so the browser sends it when Google sends the person back.
  sameSite: "lax",
  path: "/",
} as const;
export const CONNECT_ATTEMPT_MAX_AGE_SECONDS = 600;

export const GOOGLE_CALENDAR_CALLBACK_PATH = "/api/google-calendar/callback";

const ERROR_STATUS_BY_CODE: Record<string, number> = {
  "not-signed-in": 401,
  "google-calendar-not-set-up": 503,
  "google-calendar-unavailable": 502,
  "google-calendar-refused": 502,
};

/** The signed-in person, checked with Supabase rather than read from the cookie alone. */
export async function getSignedInUserId(): Promise<string | null> {
  if (!getSupabaseConfig()) {
    return null;
  }
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export async function requireSignedInUserId(): Promise<string> {
  const userId = await getSignedInUserId();
  if (!userId) {
    throw createGoogleCalendarError("not-signed-in", "No one is signed in.");
  }
  return userId;
}

/** JSON that browsers and proxies never store, since it's one person's calendar. */
export function createPrivateJsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export function createErrorResponse(error: unknown): Response {
  const code = getErrorCode(error);
  if (!code || !(error instanceof Error)) {
    console.error("Google Calendar request failed:", error);
    return createPrivateJsonResponse({ code: "", message: "Unexpected server error." }, 500);
  }
  if (code !== "not-signed-in") {
    console.error(`Google Calendar request failed: ${code}: ${error.message}`);
  }
  return createPrivateJsonResponse({ code, message: error.message }, ERROR_STATUS_BY_CODE[code] ?? 500);
}

export function encodeConnectAttempt({ state, codeVerifier, userId }: GoogleCalendarConnectAttempt): string {
  return [state, codeVerifier, userId].join(".");
}

export function decodeConnectAttempt(cookieValue: string | undefined): GoogleCalendarConnectAttempt | null {
  const [state, codeVerifier, userId] = (cookieValue ?? "").split(".");
  return state && codeVerifier && userId ? { state, codeVerifier, userId } : null;
}
