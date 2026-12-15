import type { PermissionKey } from "@/types/permissions";

export const PERMISSION_DEFINITIONS: Record<PermissionKey, { label: string; description: string }> = {
  people: {
    label: "People",
    description: "Edit people on Team and access (name, job title, manager and role), and manage mention groups.",
  },
  proposals: {
    label: "Proposals",
    description: "See every proposal in the business, and edit, decline, withdraw or approve any of them.",
  },
  insights: {
    label: "Insights",
    description: "See the Leadership dashboard and the access log.",
  },
  card_helpers: {
    label: "Manage card helpers",
    description: "Add or remove helpers on any card in the business, and choose what helpers may do.",
  },
  portal_settings: {
    label: "Portal settings",
    description: "Turn portal features on or off, Google Chat updates and test, and the Monday import.",
  },
};
