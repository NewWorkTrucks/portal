import { PORTAL_FEATURE_OPTIONS } from "@/constants/portal-features";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { PortalFeatureFlagRow } from "@/types/live/rows";
import type { EnabledPortalFeature, PortalFeature } from "@/types/portal-features";

function getSupabase() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("Live mode isn't set up.");
  }
  return supabase;
}

/** The features turned on in the signed-in person's businesses (live mode). No saved flag means off. */
export async function getEnabledPortalFeatures(): Promise<EnabledPortalFeature[]> {
  const { data, error } = await getSupabase()
    .from("kanban_feature_flags")
    .select("business_id, feature")
    .eq("is_enabled", true)
    .in(
      "feature",
      PORTAL_FEATURE_OPTIONS.map((featureOption) => featureOption.feature),
    );
  if (error) {
    throw error;
  }
  return (data as PortalFeatureFlagRow[]).map((flagRow) => ({
    feature: flagRow.feature,
    businessId: flagRow.business_id,
  }));
}

/** Turns a feature on or off for everyone in a business (live mode, admins only). */
export async function setPortalFeature(
  businessId: string,
  feature: PortalFeature,
  isEnabled: boolean,
): Promise<void> {
  const { error } = await getSupabase().rpc("kanban_set_feature_flag", {
    p_business_id: businessId,
    p_feature: feature,
    p_is_enabled: isEnabled,
  });
  if (error) {
    throw error;
  }
}
