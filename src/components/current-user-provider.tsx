"use client";

import { createContext, type ReactNode, useContext, useState } from "react";
import { useDevicePreferences } from "@/components/device-preferences-provider";
import { IS_USER_SIMULATION_ENABLED } from "@/constants/feature-flags";
import { doesPersonHavePermission, replacePermissionGrantsForBusiness } from "@/lib/permissions";
import type { Business } from "@/types/business";
import type { CurrentUserContextValue } from "@/types/current-user";
import type { PermissionGrant, PermissionGrantsByPermission, PermissionKey } from "@/types/permissions";
import type { ProfileFormValues } from "@/types/profile";
import type { TeamMember, TeamMemberFormValues } from "@/types/team";

/** Filled by the mock provider below or by LiveCurrentUserProvider, depending on data mode. */
export const CurrentUserContext = createContext<CurrentUserContextValue | null>(null);

type CurrentUserProviderProps = {
  teamMembers: TeamMember[];
  permissionGrants: PermissionGrant[];
  businesses: Business[];
  signedInUserId: string;
  children: ReactNode;
};

/**
 * Knows who is signed in and, in development only, who we are "viewing as".
 * Simulation only changes what this client shows and who it attributes actions to.
 */
/** Mock mode: the sample team, with development-only "view as" and business switching. */
export function CurrentUserProvider({
  teamMembers: initialTeamMembers,
  permissionGrants: initialPermissionGrants,
  businesses,
  signedInUserId,
  children,
}: CurrentUserProviderProps) {
  const { defaultBusinessId } = useDevicePreferences();

  const [teamMembers, setTeamMembers] = useState(initialTeamMembers);
  const [simulatedUserId, setSimulatedUserId] = useState<string | null>(null);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [permissionGrants, setPermissionGrants] = useState(initialPermissionGrants);

  const signedInUser =
    teamMembers.find((teamMember) => teamMember.id === signedInUserId) ?? teamMembers[0];
  const simulatedUser = IS_USER_SIMULATION_ENABLED
    ? teamMembers.find((teamMember) => teamMember.id === simulatedUserId)
    : undefined;
  const currentUser = simulatedUser ?? signedInUser;
  const availableBusinesses = businesses.filter((business) =>
    currentUser.businessIds.includes(business.id),
  );
  // Falls back to the user's first business, e.g. after viewing as someone outside the selected one.
  // TODO: Production picks the business from the signed-in session; switching is development-only for now.
  const currentBusiness =
    availableBusinesses.find((business) => business.id === selectedBusinessId) ??
    availableBusinesses.find((business) => business.id === defaultBusinessId) ??
    availableBusinesses[0] ??
    businesses[0];

  function simulateUser(teamMemberId: string | null) {
    if (!IS_USER_SIMULATION_ENABLED) {
      return;
    }

    setSimulatedUserId(teamMemberId === signedInUser.id ? null : teamMemberId);
  }

  async function updateSignedInUserProfile(profileFormValues: ProfileFormValues) {
    // Mock mode: kept in this browser tab only.
    setTeamMembers((previousTeamMembers) =>
      previousTeamMembers.map((teamMember) =>
        teamMember.id === signedInUser.id
          ? { ...teamMember, name: profileFormValues.fullName, jobTitle: profileFormValues.jobTitle }
          : teamMember,
      ),
    );
    return null;
  }

  async function updateSignedInUsername(username: string) {
    // Mock mode: kept in this browser tab only.
    setTeamMembers((previousTeamMembers) =>
      previousTeamMembers.map((teamMember) =>
        teamMember.id === signedInUser.id ? { ...teamMember, username: username.trim().toLowerCase() } : teamMember,
      ),
    );
    return null;
  }

  async function updateSignedInUserPhoto(photoFile: File | null) {
    // Mock mode: a link to the file in this browser tab only.
    const photoUrl = photoFile ? URL.createObjectURL(photoFile) : undefined;
    setTeamMembers((previousTeamMembers) =>
      previousTeamMembers.map((teamMember) =>
        teamMember.id === signedInUser.id ? { ...teamMember, photoUrl } : teamMember,
      ),
    );
    return null;
  }

  async function updateTeamMember(teamMemberId: string, teamMemberFormValues: TeamMemberFormValues) {
    // Mock mode: kept in this browser tab only.
    setTeamMembers((previousTeamMembers) =>
      previousTeamMembers.map((teamMember) =>
        teamMember.id === teamMemberId
          ? {
              ...teamMember,
              name: teamMemberFormValues.fullName,
              jobTitle: teamMemberFormValues.jobTitle,
              reportsToId: teamMemberFormValues.reportsToId || undefined,
              role: teamMemberFormValues.role,
            }
          : teamMember,
      ),
    );
    return null;
  }

  async function updatePermissionGrants(grantsByPermission: PermissionGrantsByPermission) {
    // Mock mode: kept in this browser tab only.
    setPermissionGrants((previousGrants) =>
      replacePermissionGrantsForBusiness(previousGrants, currentBusiness.id, grantsByPermission),
    );
    return null;
  }

  function selectBusiness(businessId: string) {
    if (IS_USER_SIMULATION_ENABLED) {
      setSelectedBusinessId(businessId);
    }
  }

  return (
    <CurrentUserContext.Provider
      value={{
        teamMembers,
        signedInUser,
        currentUser,
        isSimulatingUser: currentUser.id !== signedInUser.id,
        simulateUser,
        availableBusinesses,
        currentBusiness,
        selectBusiness,
        updateSignedInUserProfile,
        updateSignedInUserPhoto,
        updateSignedInUsername,
        updateTeamMember,
        permissionGrants,
        hasPermission: (permission: PermissionKey) =>
          doesPersonHavePermission(currentUser, permission, currentBusiness.id, permissionGrants),
        updatePermissionGrants,
      }}
    >
      {children}
    </CurrentUserContext.Provider>
  );
}

export function useCurrentUser(): CurrentUserContextValue {
  const currentUserContext = useContext(CurrentUserContext);

  if (!currentUserContext) {
    throw new Error("useCurrentUser must be used inside <CurrentUserProvider>.");
  }

  return currentUserContext;
}
