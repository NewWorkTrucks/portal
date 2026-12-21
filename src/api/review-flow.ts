import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";
/** PostgREST and Postgres codes for a table that isn't there yet (the migration isn't applied). */
const MISSING_TABLE_CODES = ["PGRST205", "42P01"];

/**
 * Each business's extra approvers, as user ids (live mode). Empty while the database has no
 * approver chain yet, so the portal behaves as it did before.
 */
export async function getReviewFlows(businessIds: string[]): Promise<Record<string, string[]>> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  const { data, error } = await supabase
    .from("kanban_review_flows")
    .select("business_id, approver_ids")
    .in("business_id", businessIds);
  if (error) {
    if (MISSING_TABLE_CODES.includes(error.code)) {
      return {};
    }
    throw error;
  }
  return Object.fromEntries(
    (data as { business_id: string; approver_ids: string[] }[]).map((flowRow) => [
      flowRow.business_id,
      flowRow.approver_ids,
    ]),
  );
}

/** Sets a business's extra approvers, in order; an empty list removes them (live mode, admins only). */
export async function setReviewFlow(businessId: string, approverIds: string[]): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  const { error } = await supabase.rpc("kanban_set_review_flow", {
    p_business_id: businessId,
    p_approver_ids: approverIds,
  });
  if (error) {
    throw error;
  }
}
