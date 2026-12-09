import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { WeeklyReportRecipient, WeeklyReportTestValues } from "@/types/weekly-reports";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";

/** The leadership recipients (live mode). The database lets only admins read them. */
export async function getWeeklyReportRecipients(): Promise<WeeklyReportRecipient[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  const { data, error } = await supabase.from("weekly_report_recipients").select("email, name").order("name");
  if (error) {
    throw error;
  }
  return (data ?? []) as WeeklyReportRecipient[];
}

/** Replaces the whole leadership recipient list (live mode). Resolves to an error message, or null when saved. */
export async function saveWeeklyReportRecipients(recipients: WeeklyReportRecipient[]): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return LIVE_MODE_NOT_SET_UP_MESSAGE;
  }
  const { error } = await supabase.rpc("kanban_admin_set_weekly_report_recipients", { p_recipients: recipients });
  return error ? error.message : null;
}

/** Queues a test email to a company address (live mode). Resolves to an error message, or null when queued. */
export async function requestWeeklyReportTest(
  businessId: string,
  testValues: WeeklyReportTestValues,
): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return LIVE_MODE_NOT_SET_UP_MESSAGE;
  }
  const { error } = await supabase.rpc("kanban_request_weekly_report_test", {
    p_business_id: businessId,
    p_kind: testValues.kind,
    p_person_id: testValues.personId,
    p_to_email: testValues.toEmail,
  });
  return error ? error.message : null;
}
