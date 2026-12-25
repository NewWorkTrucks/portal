import type { Business } from "@/types/business";
import type { PermissionKey } from "@/types/permissions";
import type { TeamMember } from "@/types/team";

/** Who the Kanban board acts as, and the businesses and permissions it may use. The host app supplies it. */
export type KanbanIdentity = {
  teamMembers: TeamMember[];
  /** The account that is actually signed in. */
  signedInUser: TeamMember;
  /** Who the board acts as: the simulated user while "viewing as", otherwise the signed-in user. */
  currentUser: TeamMember;
  isSimulatingUser: boolean;
  /** Businesses the current user belongs to. */
  availableBusinesses: Business[];
  /** The businesses whose cards the board shows: one, or all of the user's when they pick "All businesses". */
  boardBusinesses: Business[];
  /** The business whose cards the board shows. */
  currentBusiness: Business;
  /** Switch which business the board shows. */
  selectBusiness: (businessId: string) => void;
  /** Whether the current user holds a permission in the current business. */
  hasPermission: (permission: PermissionKey) => boolean;
};
