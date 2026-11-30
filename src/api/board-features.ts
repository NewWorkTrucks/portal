import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { BoardFeature } from "@/types/board-features";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";

/** Which of these businesses have a board feature turned on (live mode). No saved flag means off. */
export async function getBusinessIdsWithFeature(feature: BoardFeature, businessIds: string[]): Promise<string[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  const { data, error } = await supabase
    .from("kanban_feature_flags")
    .select("business_id")
    .eq("feature", feature)
    .eq("is_enabled", true)
    .in("business_id", businessIds);
  if (error) {
    throw error;
  }
  return data.map((flagRow) => flagRow.business_id as string);
}

/** Turns a board feature on or off for everyone in a business (live mode, admins only). */
export async function setBoardFeature(businessId: string, feature: BoardFeature, isEnabled: boolean): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  const { error } = await supabase.rpc("kanban_set_feature_flag", {
    p_business_id: businessId,
    p_feature: feature,
    p_is_enabled: isEnabled,
  });
  if (error) {
    throw error;
  }
}
