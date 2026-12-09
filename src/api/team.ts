import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { TeamMemberFormValues } from "@/types/team";

/**
 * Saves an admin's edits to one person in a business (live mode). The kanban_admin_update_person
 * function checks the caller is an admin there, blocks a reporting loop and keeps one admin in place.
 * Throws with the database's plain-language message when it refuses.
 */
export async function updateTeamMemberInBusiness(
  businessId: string,
  teamMemberId: string,
  teamMemberFormValues: TeamMemberFormValues,
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("Live mode isn't set up.");
  }
  const { error } = await supabase.rpc("kanban_admin_update_person", {
    p_business_id: businessId,
    p_person_id: teamMemberId,
    p_full_name: teamMemberFormValues.fullName,
    p_job_title: teamMemberFormValues.jobTitle,
    p_reports_to: teamMemberFormValues.reportsToId || null,
    p_role: teamMemberFormValues.role,
  });
  if (error) {
    throw new Error(error.message);
  }
}
