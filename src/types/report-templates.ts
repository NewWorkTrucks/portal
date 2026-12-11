export type ReportTemplateKey =
  | "daily-person"
  | "daily-leadership"
  | "friday-person"
  | "friday-leadership"
  | "monday-person"
  | "monday-leadership";

export type ReportStage = "done" | "needs-review" | "stuck" | "waiting" | "working-on-it" | "deferred" | "not-started";

/** One saved template, or the default when nobody has edited it. */
export type ReportTemplateRow = {
  key: ReportTemplateKey;
  subject: string;
  body: string;
  isCustom: boolean;
  updatedByName: string | null;
  updatedAt: string | null;
};

export type ReportSendLogStatus = "queued" | "sending" | "sent" | "failed" | "skipped";

export type ReportSendLogRow = {
  id: string;
  kind: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  status: ReportSendLogStatus;
  error: string | null;
  isTest: boolean;
  createdAt: string;
  finishedAt: string | null;
};

/** Sample data for the live preview: the same placeholders the server fills in. */
export type PreviewCard = {
  title: string;
  ownerName?: string;
  businessShortName?: string;
  daysInStage?: string;
  dueDate?: string;
  latestNote?: string;
};

export type PreviewData = {
  values: Record<string, string>;
  stages: Partial<Record<ReportStage, PreviewCard[]>>;
};

/** Where the email preview's data comes from: made-up sample data, or the business's real cards. */
export type PreviewDataSource = "sample" | "live";
