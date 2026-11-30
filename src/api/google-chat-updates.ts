import { DEFAULT_GOOGLE_CHAT_UPDATE_FLAGS } from "@/constants/google-chat-updates";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { GoogleChatUpdateFlagRow } from "@/types/live/rows";
import type { GoogleChatUpdateFlags, GoogleChatUpdateKind } from "@/types/google-chat-updates";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";

/** Which Google Chat updates a business sends (live mode, admins only). */
export async function getGoogleChatUpdateFlags(businessId: string): Promise<GoogleChatUpdateFlags> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  const { data, error } = await supabase
    .from("google_chat_update_flags")
    .select("update_kind, is_enabled")
    .eq("business_id", businessId);
  if (error) {
    throw error;
  }
  const savedFlags = Object.fromEntries(
    (data as GoogleChatUpdateFlagRow[]).map((flagRow) => [flagRow.update_kind, flagRow.is_enabled]),
  );
  return { ...DEFAULT_GOOGLE_CHAT_UPDATE_FLAGS, ...savedFlags };
}

/** Turns one Google Chat update on or off for everyone in a business (live mode, admins only). */
export async function setGoogleChatUpdateFlag(
  businessId: string,
  updateKind: GoogleChatUpdateKind,
  isEnabled: boolean,
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  const { error } = await supabase.rpc("kanban_set_google_chat_update_flag", {
    p_business_id: businessId,
    p_update_kind: updateKind,
    p_is_enabled: isEnabled,
  });
  if (error) {
    throw error;
  }
}
