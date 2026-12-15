/** Extra permissions an admin grants to people in one business (Settings → Permissions). Admins hold all of them. */
export const PERMISSION_KEYS = ["people", "proposals", "insights", "portal_settings", "card_helpers"] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];

/** One person's grant of one permission in one business. */
export type PermissionGrant = {
  businessId: string;
  userId: string;
  permission: PermissionKey;
};

/** The people who hold each permission in one business; the page saves all of them together. */
export type PermissionGrantsByPermission = Record<PermissionKey, string[]>;
