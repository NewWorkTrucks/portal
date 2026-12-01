import { type NextRequest, NextResponse } from "next/server";
import { getGoogleCalendarConfig } from "@/lib/google-calendar/config";
import { saveRefreshToken } from "@/lib/google-calendar/connection-store";
import { getErrorCode } from "@/lib/google-calendar/errors";
import { exchangeAuthorizationCode } from "@/lib/google-calendar/google-api";
import {
  CONNECT_ATTEMPT_COOKIE,
  CONNECT_ATTEMPT_COOKIE_OPTIONS,
  decodeConnectAttempt,
  getSignedInUserId,
  GOOGLE_CALENDAR_CALLBACK_PATH,
} from "@/lib/google-calendar/route-helpers";
import type { GoogleCalendarConnectOutcome } from "@/types/google-calendar";

/** Where Google sends the person back. Always ends on the dashboard, with the outcome in the URL. */
export async function GET(request: NextRequest) {
  const outcome = await finishConnecting(request);
  const response = NextResponse.redirect(new URL(`/dashboard?calendar=${outcome}`, request.nextUrl.origin));
  // Each attempt works once.
  response.cookies.set(CONNECT_ATTEMPT_COOKIE, "", { ...CONNECT_ATTEMPT_COOKIE_OPTIONS, maxAge: 0 });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

async function finishConnecting(request: NextRequest): Promise<GoogleCalendarConnectOutcome> {
  const { searchParams, origin } = request.nextUrl;
  const attempt = decodeConnectAttempt(request.cookies.get(CONNECT_ATTEMPT_COOKIE)?.value);
  const userId = await getSignedInUserId();
  // Only finish an attempt this browser started, for the person who started it. Otherwise someone
  // could link their own Google account to another person's portal account.
  if (!attempt || !userId || attempt.userId !== userId || searchParams.get("state") !== attempt.state) {
    return "failed";
  }
  if (searchParams.get("error") === "access_denied") {
    return "cancelled";
  }
  const code = searchParams.get("code");
  const config = getGoogleCalendarConfig();
  if (!config) {
    return "not-set-up";
  }
  if (!code) {
    console.error("Google Calendar wasn't connected: Google sent no code.");
    return "failed";
  }

  try {
    const { refreshToken } = await exchangeAuthorizationCode(config, {
      code,
      codeVerifier: attempt.codeVerifier,
      redirectUri: new URL(GOOGLE_CALENDAR_CALLBACK_PATH, origin).toString(),
    });
    if (!refreshToken) {
      return "permission-missing";
    }
    await saveRefreshToken(config, userId, refreshToken);
    return "connected";
  } catch (connectError) {
    console.error(
      `Google Calendar wasn't connected: ${getErrorCode(connectError) ?? "unexpected"}: ${
        connectError instanceof Error ? connectError.message : "unknown error"
      }`,
    );
    return "failed";
  }
}
