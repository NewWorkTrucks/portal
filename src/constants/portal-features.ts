import type { PortalFeatureOption } from "@/types/portal-features";

export const PORTAL_FEATURE_OPTIONS: PortalFeatureOption[] = [
  {
    feature: "proposals",
    label: "Proposals",
    description: "Shows the Proposals page, where people suggest work for their managers to approve.",
  },
  {
    feature: "meetings",
    label: "Meetings",
    description:
      "Shows Today's meetings on the dashboard. Someone who's also in another business with meetings on still sees it there.",
  },
  {
    feature: "daily-reports",
    label: "Daily reports",
    description: "Monday to Thursday at 6:30 PM, each person gets their day at a glance, and the daily recipients get the team's day. Turned on per business; Friday uses the weekly report instead.",
  },
  {
    feature: "weekly-reports",
    label: "Weekly reports",
    description:
      "Friday evening: each person's accomplishments. Monday morning: each person's priorities. Leadership gets a combined email. Recipients and tests are under Settings → Weekly reports.",
  },
];
