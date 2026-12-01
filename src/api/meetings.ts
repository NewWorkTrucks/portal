import type { DisconnectCalendarResult } from "@/types/google-calendar";
import type { TodaysMeetingsResult } from "@/types/meeting";

const NETWORK_ERROR_MESSAGE = "Failed to fetch";

/** Calls one of the portal's calendar routes. Errors keep their code, so describeRequestError can explain them. */
async function requestCalendarRoute<Result>(path: string, method: "GET" | "DELETE"): Promise<Result> {
  let response: Response;
  try {
    response = await fetch(`/api/google-calendar/${path}`, { method, cache: "no-store" });
  } catch {
    throw new Error(NETWORK_ERROR_MESSAGE);
  }
  if (!response.ok) {
    const errorBody = (await response.json().catch(() => ({}))) as { code?: string; message?: string };
    throw { code: errorBody.code ?? "", message: errorBody.message ?? `HTTP ${response.status}` };
  }
  return (await response.json()) as Result;
}

/**
 * The signed-in person's own meetings for today, US Central, earliest first (live mode).
 * This is the only place the dashboard gets meetings from. They come from Google Calendar; another
 * source such as Read AI can return the same `Meeting` objects without changing the box (US-2.3).
 */
export function getMyTodaysMeetings(): Promise<TodaysMeetingsResult> {
  return requestCalendarRoute("meetings", "GET");
}

/** Removes the portal's access to the signed-in person's calendar (live mode). */
export function disconnectMyCalendar(): Promise<DisconnectCalendarResult> {
  return requestCalendarRoute("connection", "DELETE");
}
