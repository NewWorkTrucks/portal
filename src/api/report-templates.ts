import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { describeRequestError } from "@/lib/request-error";
import type { RequestErrorDescription } from "@/types/request-error";
import type {
  PreviewCard,
  PreviewData,
  ReportSendLogRow,
  ReportStage,
  ReportTemplateKey,
  ReportTemplateRow,
} from "@/types/report-templates";

const LIVE_MODE_UNAVAILABLE: RequestErrorDescription = {
  title: "Live mode isn't set up",
  description: "This page needs the live database connection. Ask the development lead to check the Supabase settings.",
  technicalDetails: "The Supabase browser client is not configured.",
};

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

/** Every template, saved or default (live mode). Throws on failure; the section shows the error. */
export async function getReportTemplates(): Promise<ReportTemplateRow[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("The Supabase browser client is not configured.");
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

type ReportLivePreviewDatabaseRow = {
  values: Record<string, string>;
  stages: Partial<Record<ReportStage, PreviewCard[]>>;
};

/**
 * The real data one template would be built from, for this business, right now (live mode). Person templates
 * use the signed-in person's cards; leadership templates use every card. Nothing is sent. Throws on failure.
 */
export async function getReportLivePreview(businessId: string, templateKey: ReportTemplateKey): Promise<PreviewData> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("The Supabase browser client is not configured.");
  const { data, error } = await supabase.rpc("kanban_get_report_live_preview", {
    p_business_id: businessId,
    p_key: templateKey,
  });
  if (error) throw error;
  const row = data as ReportLivePreviewDatabaseRow;
  return { values: row.values ?? {}, stages: row.stages ?? {} };
}

/** Saves a template (live mode). Resolves to a plain-words error, or null when saved. */
export async function saveReportTemplate(
  key: ReportTemplateKey,
  subject: string,
  body: string,
): Promise<RequestErrorDescription | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return LIVE_MODE_UNAVAILABLE;
  const { error } = await supabase.rpc("kanban_set_report_template", { p_key: key, p_subject: subject, p_body: body });
  return error ? describeRequestError(error, "save the report template") : null;
}

/** Puts a template back to the default (live mode). Resolves to a plain-words error, or null when reset. */
export async function resetReportTemplate(key: ReportTemplateKey): Promise<RequestErrorDescription | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return LIVE_MODE_UNAVAILABLE;
  const { error } = await supabase.rpc("kanban_reset_report_template", { p_key: key });
  return error ? describeRequestError(error, "reset the report template") : null;
}

/** The latest report emails and what happened to each (live mode). Throws on failure. */
export async function getReportSendLog(limit: number): Promise<ReportSendLogRow[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("The Supabase browser client is not configured.");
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
