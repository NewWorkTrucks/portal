import type { WeeklyReportTestKind } from "@/types/weekly-reports";

/** Test emails may only go to these company domains. The database enforces the same list. */
export const COMPANY_EMAIL_DOMAINS = ["newworktrucks.com", "verilotim.com", "registerworktrucks.com", "nwtos.com"];

export const WEEKLY_REPORT_TEST_KIND_OPTIONS: {
  value: WeeklyReportTestKind;
  label: string;
  isForPerson: boolean;
}[] = [
  { value: "accomplishments", label: "Friday: what a person finished", isForPerson: true },
  { value: "priorities", label: "Monday: a person's priorities", isForPerson: true },
  { value: "leadership-accomplishments", label: "Friday: leadership summary", isForPerson: false },
  { value: "leadership-priorities", label: "Monday: leadership summary", isForPerson: false },
];
