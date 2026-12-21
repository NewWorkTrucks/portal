import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";
// PostgREST and Postgres say a missing table this way, as it is until the migration is applied.
const MISSING_TABLE_CODES = ["PGRST205", "42P01"];

function getClient() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  return supabase;
}

/** The addresses of the browsers you registered (RLS returns only yours), or null before push is set up. */
export async function listMyPushEndpoints(): Promise<string[] | null> {
  const { data, error } = await getClient().from("push_subscriptions").select("endpoint");
  if (error) {
    if (MISSING_TABLE_CODES.includes(error.code)) {
      return null;
    }
    throw error;
  }
  return (data as { endpoint: string }[]).map((row) => row.endpoint);
}

export async function savePushSubscription(subscription: PushSubscription): Promise<void> {
  const { endpoint, keys } = subscription.toJSON();
  const { error } = await getClient().rpc("portal_save_push_subscription", {
    p_endpoint: endpoint,
    p_p256dh: keys?.p256dh,
    p_auth: keys?.auth,
    p_user_agent: navigator.userAgent,
  });
  if (error) {
    throw error;
  }
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  const { error } = await getClient().rpc("portal_remove_push_subscription", { p_endpoint: endpoint });
  if (error) {
    throw error;
  }
}

export async function sendTestPush(): Promise<void> {
  const { error } = await getClient().rpc("portal_send_test_push");
  if (error) {
    throw error;
  }
}
