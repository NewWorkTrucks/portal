import type { TodaysMeetingsResult } from "@/types/meeting";

/**
 * The signed-in person's own meetings for today, US Central, earliest first (live mode).
 * This is the only place that knows where meetings come from. Google Calendar or Read AI plugs in
 * here and returns `Meeting` objects, so the dashboard box doesn't change (US-2.3).
 */
export async function getMyTodaysMeetings(): Promise<TodaysMeetingsResult> {
  // TODO: Read from the meeting source once it's decided (US-2.1). It must return only the signed-in
  // person's meetings, enforced on the server. No window.alert here: this runs on every dashboard load.
  return { status: "not-connected" };
}
