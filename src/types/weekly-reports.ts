/** Who gets a report by email (Settings → Reports). */
export type ReportRecipient = {
  email: string;
  name: string;
};

/** Which report a recipient list belongs to. */
export type ReportKind = "daily" | "weekly";

/** Which weekly email a test sends: Friday or Monday, for one person or for leadership. */
export type WeeklyReportTestKind =
  | "accomplishments"
  | "priorities"
  | "leadership-accomplishments"
  | "leadership-priorities";

export type WeeklyReportTestValues = {
  kind: WeeklyReportTestKind;
  /** Whose email is tested. Null for leadership emails. */
  personId: string | null;
  /** Where the test goes. Must be a company address. */
  toEmail: string;
};
