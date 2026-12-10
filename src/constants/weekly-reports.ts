import type { WeeklyReportTestKind } from "@/types/weekly-reports";

/** Test emails may only go to these company domains. The database enforces the same list. */
export const COMPANY_EMAIL_DOMAINS = ["newworktrucks.com", "verilotim.com", "registerworktrucks.com", "nwtos.com"];

export const WEEKLY_REPORT_TEST_KIND_OPTIONS: {
  value: WeeklyReportTestKind;
  label: string;
  isForPerson: boolean;
}[] = [
  { value: "daily-person", label: "Daily: a person's day", isForPerson: true },
  { value: "daily-leadership", label: "Daily: leadership", isForPerson: false },
  { value: "friday-person", label: "Friday: what a person finished", isForPerson: true },
  { value: "friday-leadership", label: "Friday: leadership", isForPerson: false },
  { value: "monday-person", label: "Monday: a person's priorities", isForPerson: true },
  { value: "monday-leadership", label: "Monday: leadership", isForPerson: false },
];
