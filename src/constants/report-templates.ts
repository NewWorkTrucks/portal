import type { PreviewData, ReportStage, ReportTemplateKey } from "@/types/report-templates";

export const REPORT_TEMPLATE_OPTIONS: { key: ReportTemplateKey; label: string }[] = [
  { key: "daily-person", label: "Daily: a person" },
  { key: "daily-leadership", label: "Daily: leadership" },
  { key: "friday-person", label: "Friday: a person" },
  { key: "friday-leadership", label: "Friday: leadership" },
  { key: "monday-person", label: "Monday: a person" },
  { key: "monday-leadership", label: "Monday: leadership" },
];

/** Stage meanings, shown under each stage heading in every report. Mirrors the server's renderer. */
export const REPORT_STAGE_EXPLANATIONS: Record<ReportStage, { label: string; explanation: string }> = {
  done: { label: "Done", explanation: "Finished and closed out" },
  "needs-review": { label: "Needs review", explanation: "Waiting on a reviewer's sign-off" },
  stuck: { label: "Stuck", explanation: "Blocked; needs a decision or help" },
  waiting: { label: "Waiting", explanation: "Paused on someone or something outside the team" },
  "working-on-it": { label: "Working on it", explanation: "In progress now" },
  deferred: { label: "Deferred", explanation: "Moved to later on purpose" },
  "not-started": { label: "Not started", explanation: "Planned, not begun" },
};

/** The placeholders an editor can insert. The server refuses any other name. */
export const REPORT_VALUE_GROUPS: { groupName: string; values: { name: string; label: string }[] }[] = [
  {
    groupName: "Person",
    values: [
      { name: "person_first_name", label: "First name" },
      { name: "person_name", label: "Full name" },
      { name: "recipient_first_name", label: "Recipient's first name" },
    ],
  },
  {
    groupName: "Dates and business",
    values: [
      { name: "date", label: "Date" },
      { name: "week_label", label: "Week of" },
      { name: "business_name", label: "Business" },
      { name: "business_short_name", label: "Business (short)" },
    ],
  },
  {
    groupName: "Totals and lists",
    values: [
      { name: "totals_line", label: "Totals line" },
      { name: "highlights", label: "Highlights" },
      { name: "daily_tasks", label: "Daily Tasks" },
      { name: "due_tomorrow", label: "Due tomorrow" },
      { name: "missed_update", label: "Missed update" },
      { name: "overdue", label: "Overdue" },
      { name: "due_this_week", label: "Due this week" },
    ],
  },
  {
    groupName: "Stages",
    values: (Object.keys(REPORT_STAGE_EXPLANATIONS) as ReportStage[]).map((stage) => ({
      name: `stage:${stage}`,
      label: `Stage: ${REPORT_STAGE_EXPLANATIONS[stage].label}`,
    })),
  },
  {
    groupName: "Links",
    values: [
      { name: "board_link", label: "Open the board" },
      { name: "my_work_link", label: "Open your cards" },
    ],
  },
];

export const ALL_REPORT_PLACEHOLDERS = REPORT_VALUE_GROUPS.flatMap((group) => group.values.map((value) => value.name));

/** Sample data for the preview, shaped like the report data the server builds. */
export const SAMPLE_PREVIEW_DATA: PreviewData = {
  values: {
    person_first_name: "Robin",
    person_name: "Robin Cruz",
    recipient_first_name: "Chris",
    business_name: "New Work Trucks",
    business_short_name: "NWT",
    date: "Thu, Dec 11",
    week_label: "Dec 8",
    totals_line: "2 finished · 1 in progress · 1 stuck · 1 in review",
    highlights: "Most finished: Robin (2) · Longest stuck: Fleet insurance renewal (3 days)",
    daily_tasks: "Daily Tasks: 4 of 5 done",
    due_tomorrow: "Due tomorrow: Q1 pricing sheet",
    missed_update: "",
    overdue: "",
    due_this_week: "Due this week: Q1 pricing sheet",
    board_link: "Open the board",
    my_work_link: "Open your cards",
  },
  stages: {
    done: [
      { title: "Website quote form fix", ownerName: "Robin", daysInStage: "today", latestNote: "**Progress (On track):**\n- Quote form saves again\n- _Checked_ on Safari\n\n**Next:** Watch for new quotes\n\n**Issues:** None" },
      { title: "Truck photo upload", ownerName: "Robin", daysInStage: "today" },
    ],
    stuck: [{ title: "Fleet insurance renewal", ownerName: "Robin", daysInStage: "3 days", latestNote: "Waiting on carrier quote" }],
    "needs-review": [{ title: "Q1 pricing sheet", ownerName: "KC", daysInStage: "1 day", latestNote: "Ready for Miggy" }],
    "working-on-it": [{ title: "Verilot onboarding deck", ownerName: "Robin", daysInStage: "2 days" }],
  },
};
