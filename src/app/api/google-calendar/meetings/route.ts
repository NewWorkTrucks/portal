import { connection } from "next/server";
import { getGoogleCalendarConfig } from "@/lib/google-calendar/config";
import { findConnection } from "@/lib/google-calendar/connection-store";
import { getAccessToken, listEventsAroundDay } from "@/lib/google-calendar/google-api";
import { getMeetingsOnDay } from "@/lib/google-calendar/meetings";
import {
  createErrorResponse,
  createPrivateJsonResponse,
  requireSignedInUserId,
} from "@/lib/google-calendar/route-helpers";
import { getCentralToday } from "@/lib/daily-tasks";
import type { TodaysMeetingsResult } from "@/types/meeting";

/** The signed-in person's meetings today. Takes no input, so no one can ask for another person's. */
export async function GET() {
  // Never run at build time, when there is no signed-in person to check.
  await connection();
  try {
    return createPrivateJsonResponse(await loadTodaysMeetings(await requireSignedInUserId()));
  } catch (loadError) {
    return createErrorResponse(loadError);
  }
}

async function loadTodaysMeetings(userId: string): Promise<TodaysMeetingsResult> {
  const config = getGoogleCalendarConfig();
  if (!config) {
    return { status: "not-set-up" };
  }
  const connection = await findConnection(config, userId);
  if (!connection) {
    return { status: "not-connected" };
  }
  const accessToken = connection.refreshToken ? await getAccessToken(config, connection.refreshToken) : null;
  if (!accessToken) {
    return { status: "reconnect-needed" };
  }
  const today = getCentralToday();
  const events = await listEventsAroundDay(accessToken, today);
  return events ? { status: "ready", meetings: getMeetingsOnDay(events, today) } : { status: "reconnect-needed" };
}
