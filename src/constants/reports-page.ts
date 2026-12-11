import { History, Mail, Send, UsersRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReportKind, ReportsTab } from "@/types/weekly-reports";

export const REPORTS_TAB_PARAM = "tab";
export const DEFAULT_REPORTS_TAB: ReportsTab = "recipients";

export const REPORTS_TABS: {
  value: ReportsTab;
  label: string;
  Icon: LucideIcon;
}[] = [
  { value: "recipients", label: "Recipients", Icon: UsersRound },
  { value: "templates", label: "Email templates", Icon: Mail },
  { value: "testing", label: "Testing", Icon: Send },
  { value: "send-log", label: "Send log", Icon: History },
];

export const RECIPIENT_LISTS: {
  reportKind: ReportKind;
  title: string;
  description: string;
}[] = [
  {
    reportKind: "daily",
    title: "Daily report",
    description:
      "Monday to Thursday at 6:30 PM, these people get the team's daily report, on top of each person's own.",
  },
  {
    reportKind: "weekly",
    title: "Weekly reports",
    description:
      "Each Friday and Monday, these people get one combined email for the business: totals, then each person's section.",
  },
];
