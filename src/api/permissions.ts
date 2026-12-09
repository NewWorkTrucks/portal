import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { PermissionGrantsByPermission } from "@/types/permissions";

/**
 * Replaces who holds each permission in a business (live mode). The kanban_admin_set_permission_grants
 * function checks the caller is an admin there, and that everyone named is in the business.
 * Throws with the database's plain-language message when it refuses.
 */
export async function setPermissionGrantsInBusiness(
  businessId: string,
  grantsByPermission: PermissionGrantsByPermission,
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("Live mode isn't set up.");
  }
  const { error } = await supabase.rpc("kanban_admin_set_permission_grants", {
    p_business_id: businessId,
    p_grants: grantsByPermission,
  });
  if (error) {
    throw new Error(error.message);
  }
}
