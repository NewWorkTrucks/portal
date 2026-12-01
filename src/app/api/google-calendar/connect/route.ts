import { randomBytes } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { getGoogleCalendarConfig } from "@/lib/google-calendar/config";
import { buildAuthorizationUrl } from "@/lib/google-calendar/google-api";
import {
  CONNECT_ATTEMPT_COOKIE,
  CONNECT_ATTEMPT_COOKIE_OPTIONS,
  CONNECT_ATTEMPT_MAX_AGE_SECONDS,
  encodeConnectAttempt,
  getSignedInUserId,
  GOOGLE_CALENDAR_CALLBACK_PATH,
} from "@/lib/google-calendar/route-helpers";

/** Sends the signed-in person to Google to allow read-only calendar access (US-2.1). */
export async function GET(request: NextRequest) {
  const userId = await getSignedInUserId();
  if (!userId) {
    return NextResponse.redirect(new URL("/login", request.nextUrl.origin));
  }
  const config = getGoogleCalendarConfig();
  if (!config) {
    return NextResponse.redirect(new URL("/dashboard?calendar=not-set-up", request.nextUrl.origin));
  }

  const state = randomBytes(32).toString("base64url");
  const codeVerifier = randomBytes(32).toString("base64url");
  const response = NextResponse.redirect(
    buildAuthorizationUrl(config, {
      redirectUri: new URL(GOOGLE_CALENDAR_CALLBACK_PATH, request.nextUrl.origin).toString(),
      state,
      codeVerifier,
    }),
  );
  response.cookies.set(CONNECT_ATTEMPT_COOKIE, encodeConnectAttempt({ state, codeVerifier, userId }), {
    ...CONNECT_ATTEMPT_COOKIE_OPTIONS,
    maxAge: CONNECT_ATTEMPT_MAX_AGE_SECONDS,
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
