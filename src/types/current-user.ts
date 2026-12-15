import type { Business } from "@/types/business";
import type { PermissionGrant, PermissionGrantsByPermission, PermissionKey } from "@/types/permissions";
import type { ProfileFormValues } from "@/types/profile";
import type { TeamMember, TeamMemberFormValues } from "@/types/team";

export type CurrentUserContextValue = {
  teamMembers: TeamMember[];
  /** The account that is actually signed in. */
  signedInUser: TeamMember;
  /** Who the app acts as: the simulated user while "viewing as", otherwise the signed-in user. */
  currentUser: TeamMember;
  isSimulatingUser: boolean;
  /** Pass the signed-in user's id (or null) to stop viewing as someone else. */
  simulateUser: (teamMemberId: string | null) => void;
  /** Businesses the current user belongs to. */
  availableBusinesses: Business[];
  /** The business whose data the app shows; always one the current user belongs to (E4-2). */
  currentBusiness: Business;
  /** Switch which business we are viewing: development-only in mock mode, real in live mode. */
  selectBusiness: (businessId: string) => void;
  /** Saves the signed-in person's name and job title; resolves to an error message, or null when saved. */
  updateSignedInUserProfile: (profileFormValues: ProfileFormValues) => Promise<string | null>;
  updateSignedInUsername: (username: string) => Promise<string | null>;
  /** Admins only: saves a person's name, title, manager and role in the current business; resolves to an error message, or null when saved. */
  updateTeamMember: (teamMemberId: string, teamMemberFormValues: TeamMemberFormValues) => Promise<string | null>;
  /** Extra permissions people hold, in every business the signed-in person can see (Settings → Permissions). */
  permissionGrants: PermissionGrant[];
  /** Whether the current user holds a permission in the current business. Admins always do. */
  hasPermission: (permission: PermissionKey) => boolean;
  /** Admins only: replaces who holds each permission in the current business; resolves to an error message, or null when saved. */
  updatePermissionGrants: (grantsByPermission: PermissionGrantsByPermission) => Promise<string | null>;
  /** Uploads a new profile photo, or removes it when null; resolves to an error message, or null when saved. */
  updateSignedInUserPhoto: (photoFile: File | null) => Promise<string | null>;
};
