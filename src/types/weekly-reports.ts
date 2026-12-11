import type { ReportTemplateKey } from "@/types/report-templates";

/** Who gets a report by email (Settings → Reports). */
export type ReportRecipient = {
  email: string;
  name: string;
};

/** Which report a recipient list belongs to. */
export type ReportKind = "daily" | "weekly";

/** Which report a test sends: one of the six templates. */
export type WeeklyReportTestKind = ReportTemplateKey;

export type WeeklyReportTestValues = {
  kind: WeeklyReportTestKind;
  /** Whose email is tested. Null for leadership emails. */
  personId: string | null;
  /** Where the test goes. Must be a company address. */
  toEmail: string;
};

/** The tabs on the Reports page; the open one is kept in the address as ?tab=. */
export type ReportsTab = "recipients" | "templates" | "testing" | "send-log";
