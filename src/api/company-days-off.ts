import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { CompanyDayOff } from "@/types/company-days-off";

/** Company days off in one business between two workdays (YYYY-MM-DD). Empty in mock mode. */
export async function getCompanyDaysOff(businessId: string, fromWorkday: string, toWorkday: string): Promise<CompanyDayOff[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return [];
  }
  const { data, error } = await supabase
    .from("business_days_off")
    .select("workday, note")
    .eq("business_id", businessId)
    .gte("workday", fromWorkday)
    .lte("workday", toWorkday)
    .order("workday");
  if (error) {
    throw new Error(error.message);
  }
  return data.map((row) => ({ workday: row.workday, note: row.note }));
}

/**
 * Marks or unmarks a company day off (admins only). The kanban_admin_set_business_day_off function
 * checks the caller is an admin, the day is a weekday, and it is inside the allowed window.
 */
export async function setCompanyDayOff(
  businessId: string,
  workday: string,
  isDayOff: boolean,
  note: string,
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("Live mode isn't set up.");
  }
  const { error } = await supabase.rpc("kanban_admin_set_business_day_off", {
    p_business_id: businessId,
    p_workday: workday,
    p_is_day_off: isDayOff,
    p_note: note,
  });
  if (error) {
    throw new Error(error.message);
  }
}
