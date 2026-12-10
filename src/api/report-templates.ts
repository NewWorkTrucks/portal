import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { ReportSendLogRow, ReportTemplateKey, ReportTemplateRow } from "@/types/report-templates";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";

type ReportTemplateDatabaseRow = {
  key: ReportTemplateKey;
  subject: string;
  body: string;
  is_custom: boolean;
  updated_by_name: string | null;
  updated_at: string | null;
};

type ReportSendLogDatabaseRow = {
  log_id: string;
  log_kind: string;
  log_recipient_email: string;
  log_recipient_name: string;
  log_subject: string;
  log_status: ReportSendLogRow["status"];
  log_error: string | null;
  log_is_test: boolean;
  log_created_at: string;
  log_finished_at: string | null;
};

/** Every template, saved or default (live mode). Only people with the Portal settings permission can read them. */
export async function getReportTemplates(): Promise<ReportTemplateRow[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  const { data, error } = await supabase.rpc("kanban_get_report_templates");
  if (error) throw error;
  return ((data ?? []) as ReportTemplateDatabaseRow[]).map((row) => ({
    key: row.key,
    subject: row.subject,
    body: row.body,
    isCustom: row.is_custom,
    updatedByName: row.updated_by_name,
    updatedAt: row.updated_at,
  }));
}

/** Saves a template (live mode). Resolves to an error message, or null when saved. */
export async function saveReportTemplate(key: ReportTemplateKey, subject: string, body: string): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return LIVE_MODE_NOT_SET_UP_MESSAGE;
  const { error } = await supabase.rpc("kanban_set_report_template", { p_key: key, p_subject: subject, p_body: body });
  return error ? error.message : null;
}

/** Puts a template back to the default (live mode). Resolves to an error message, or null when reset. */
export async function resetReportTemplate(key: ReportTemplateKey): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return LIVE_MODE_NOT_SET_UP_MESSAGE;
  const { error } = await supabase.rpc("kanban_reset_report_template", { p_key: key });
  return error ? error.message : null;
}

/** The latest report emails and what happened to each (live mode). */
export async function getReportSendLog(limit: number): Promise<ReportSendLogRow[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  const { data, error } = await supabase.rpc("kanban_get_report_send_log", { p_limit: limit });
  if (error) throw error;
  return ((data ?? []) as ReportSendLogDatabaseRow[]).map((row) => ({
    id: row.log_id,
    kind: row.log_kind,
    recipientEmail: row.log_recipient_email,
    recipientName: row.log_recipient_name,
    subject: row.log_subject,
    status: row.log_status,
    error: row.log_error,
    isTest: row.log_is_test,
    createdAt: row.log_created_at,
    finishedAt: row.log_finished_at,
  }));
}
