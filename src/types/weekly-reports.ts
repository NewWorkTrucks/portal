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
