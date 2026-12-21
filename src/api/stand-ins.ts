import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { StandInRow } from "@/types/stand-in";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";

function requireSupabase() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  return supabase;
}

/** Everyone's stand-in entries that you can see: your businesses'. */
export async function getStandIns(): Promise<StandInRow[]> {
  const { data, error } = await requireSupabase()
    .from("review_stand_ins")
    .select("user_id, stand_in_id, starts_on, ends_on");
  if (error) {
    throw error;
  }
  return data as StandInRow[];
}

export async function setStandIn(userId: string, standInId: string, startsOn: string, endsOn: string) {
  const { error } = await requireSupabase().rpc("portal_set_stand_in", {
    p_user_id: userId,
    p_stand_in_id: standInId,
    p_starts_on: startsOn,
    p_ends_on: endsOn,
  });
  if (error) {
    throw error;
  }
}

export async function endStandIn(userId: string) {
  const { error } = await requireSupabase().rpc("portal_end_stand_in", { p_user_id: userId });
  if (error) {
    throw error;
  }
}
