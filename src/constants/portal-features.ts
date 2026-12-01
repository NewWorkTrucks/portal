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
];
