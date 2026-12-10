import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { ReportKind, ReportRecipient, WeeklyReportTestValues } from "@/types/weekly-reports";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";

const RECIPIENT_TABLE_BY_REPORT: Record<ReportKind, { tableName: string; saveFunctionName: string }> = {
  daily: { tableName: "daily_report_recipients", saveFunctionName: "kanban_admin_set_daily_report_recipients" },
  weekly: { tableName: "weekly_report_recipients", saveFunctionName: "kanban_admin_set_weekly_report_recipients" },
};

/** Who gets a report by email (live mode). The database lets only admins read these lists. */
export async function getReportRecipients(reportKind: ReportKind): Promise<ReportRecipient[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  const { data, error } = await supabase
    .from(RECIPIENT_TABLE_BY_REPORT[reportKind].tableName)
    .select("email, name")
    .order("name");
  if (error) {
    throw error;
  }
  return (data ?? []) as ReportRecipient[];
}

/** Replaces a report's whole recipient list (live mode). Resolves to an error message, or null when saved. */
export async function saveReportRecipients(
  reportKind: ReportKind,
  recipients: ReportRecipient[],
): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return LIVE_MODE_NOT_SET_UP_MESSAGE;
  }
  const { error } = await supabase.rpc(RECIPIENT_TABLE_BY_REPORT[reportKind].saveFunctionName, {
    p_recipients: recipients,
  });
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
