import type { PortalRole } from "@/types/roles";

export type TeamMember = {
  id: string;
  name: string;
  jobTitle: string;
  /** Sign-in email (live mode); read-only in the portal. */
  email?: string;
  /** Profile photo link, when they've uploaded one; initials are shown otherwise. */
  photoUrl?: string;
  role: PortalRole;
  /** Who they report to (G3). Reviews a card they gave themselves (US-4.2). */
  reportsToId?: string;
  /** What @mentions use; defaults to the name without spaces. */
  mentionHandle?: string;
  /** Optional login name, used with the password to sign in. */
  username?: string;
  /** Businesses this person can see and work in (E4-2). */
  businessIds: string[];
  /** Whether they've connected Google Calendar. Only the connection status is shared, never the account. */
  googleCalendarConnected?: boolean;
};

/** The admin-editable details of one person in the current business (Settings → Team and access). */
export type TeamMemberFormValues = {
  fullName: string;
  jobTitle: string;
  /** Who they report to; an empty string means nobody. */
  reportsToId: string;
  role: PortalRole;
};
