"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { getProfilePhotoUrls, replaceMyProfilePhoto, setProfileUsername, updateMyProfile } from "@/api/profile";
import { setPermissionGrantsInBusiness } from "@/api/permissions";
import { updateTeamMemberInBusiness } from "@/api/team";
import { CurrentUserContext } from "@/components/current-user-provider";
import { useDevicePreferences } from "@/components/device-preferences-provider";
import { Button } from "@/components/ui/button";
import { shrinkProfilePhoto } from "@/lib/profile-photo";
import { signOut } from "@/api/auth";
import { doesPersonHavePermission, replacePermissionGrantsForBusiness } from "@/lib/permissions";
import { getTwoFactorStep } from "@/lib/two-factor";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { Business } from "@/types/business";
import type { CurrentUserContextValue } from "@/types/current-user";
import type { BusinessMembershipRow, BusinessRow, PermissionGrantRow, ProfileRow } from "@/types/live/rows";
import type { PermissionGrant, PermissionGrantsByPermission, PermissionKey } from "@/types/permissions";
import type { ProfileFormValues } from "@/types/profile";
import type { TeamMember, TeamMemberFormValues } from "@/types/team";

type LiveCurrentUserProviderProps = {
  children: ReactNode;
};

type LiveUserLoadState =
  | { status: "loading" }
  | { status: "not-configured" }
  | { status: "signed-out" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      signedInUserId: string;
      profiles: ProfileRow[];
      memberships: BusinessMembershipRow[];
      businesses: BusinessRow[];
      /** Signed profile photo links by storage path. */
      photoUrlByPath: Map<string, string>;
      permissionGrants: PermissionGrant[];
      /** People who have connected Google Calendar. Ids only; see list_google_calendar_connected_members. */
      googleCalendarConnectedUserIds: string[];
    };

function LiveStatusMessage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="flex max-w-md flex-col gap-3 rounded-lg border bg-card p-6 text-sm">
        <h1 className="font-heading text-lg font-semibold">{title}</h1>
        {children}
      </div>
    </main>
  );
}

/**
 * Live mode: the signed-in Supabase user, their businesses and their teammates (E4-2, E4-3).
 * RLS decides what comes back, so this only shows people who share a business with the user.
 * "View as" is off here: the database authorizes by the real session.
 */
export default function LiveCurrentUserProvider({ children }: LiveCurrentUserProviderProps) {
  const router = useRouter();
  const { defaultBusinessId } = useDevicePreferences();

  const [loadState, setLoadState] = useState<LiveUserLoadState>({ status: "loading" });
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);

  const contextValue = useMemo((): CurrentUserContextValue | null => {
    if (loadState.status !== "ready") {
      return null;
    }

    const businesses: Business[] = loadState.businesses.map((businessRow) => ({
      id: businessRow.id,
      name: businessRow.name,
      shortName: businessRow.short_name,
    }));
    const signedInMemberships = loadState.memberships.filter(
      (membership) => membership.user_id === loadState.signedInUserId,
    );
    const availableBusinesses = businesses.filter((business) =>
      signedInMemberships.some((membership) => membership.business_id === business.id),
    );
    const currentBusiness =
      availableBusinesses.find((business) => business.id === selectedBusinessId) ??
      availableBusinesses.find((business) => business.id === defaultBusinessId) ??
      availableBusinesses[0];

    if (!currentBusiness) {
      return null;
    }

    const permissionGrants = loadState.permissionGrants;

    // A person's role is per business, so TeamMember.role is their role in the current one.
    const teamMembers: TeamMember[] = loadState.profiles
      .map((profile) => {
        const profileMemberships = loadState.memberships.filter(
          (membership) => membership.user_id === profile.id,
        );
        const currentMembership = profileMemberships.find(
          (membership) => membership.business_id === currentBusiness.id,
        );
        return {
          id: profile.id,
          name: profile.full_name,
          jobTitle: profile.job_title,
          email: profile.email ?? undefined,
          photoUrl: profile.avatar_path ? loadState.photoUrlByPath.get(profile.avatar_path) : undefined,
          mentionHandle: profile.mention_handle,
          username: profile.username ?? undefined,
          role: currentMembership?.role ?? "member",
          reportsToId: profile.reports_to ?? undefined,
          businessIds: profileMemberships.map((membership) => membership.business_id),
          googleCalendarConnected: loadState.googleCalendarConnectedUserIds.includes(profile.id),
        };
      })
      .sort((first, second) => first.name.localeCompare(second.name));
    const signedInUser = teamMembers.find(
      (teamMember) => teamMember.id === loadState.signedInUserId,
    );

    if (!signedInUser) {
      return null;
    }

    return {
      teamMembers,
      signedInUser,
      currentUser: signedInUser,
      isSimulatingUser: false,
      simulateUser: () => undefined,
      availableBusinesses,
      currentBusiness,
      selectBusiness: setSelectedBusinessId,
      updateSignedInUserProfile: async (profileFormValues: ProfileFormValues) => {
        const errorMessage = await updateMyProfile(signedInUser.id, profileFormValues);
        if (!errorMessage) {
          setLoadState((previousLoadState) =>
            previousLoadState.status === "ready"
              ? {
                  ...previousLoadState,
                  profiles: previousLoadState.profiles.map((profile) =>
                    profile.id === signedInUser.id
                      ? { ...profile, full_name: profileFormValues.fullName, job_title: profileFormValues.jobTitle }
                      : profile,
                  ),
                }
              : previousLoadState,
          );
        }
        return errorMessage;
      },
      updateSignedInUsername: async (username: string) => {
        const errorMessage = await setProfileUsername(signedInUser.id, username);
        if (!errorMessage) {
          setLoadState((previousLoadState) =>
            previousLoadState.status === "ready"
              ? {
                  ...previousLoadState,
                  profiles: previousLoadState.profiles.map((profile) =>
                    profile.id === signedInUser.id ? { ...profile, username: username.trim().toLowerCase() } : profile,
                  ),
                }
              : previousLoadState,
          );
        }
        return errorMessage;
      },
      updateTeamMember: async (teamMemberId: string, teamMemberFormValues: TeamMemberFormValues) => {
        try {
          await updateTeamMemberInBusiness(currentBusiness.id, teamMemberId, teamMemberFormValues);
        } catch (updateError) {
          return updateError instanceof Error ? updateError.message : "Couldn't save this person.";
        }
        setLoadState((previousLoadState) =>
          previousLoadState.status === "ready"
            ? {
                ...previousLoadState,
                profiles: previousLoadState.profiles.map((profile) =>
                  profile.id === teamMemberId
                    ? {
                        ...profile,
                        full_name: teamMemberFormValues.fullName,
                        job_title: teamMemberFormValues.jobTitle,
                        reports_to: teamMemberFormValues.reportsToId || null,
                      }
                    : profile,
                ),
                memberships: previousLoadState.memberships.map((membership) =>
                  membership.user_id === teamMemberId && membership.business_id === currentBusiness.id
                    ? { ...membership, role: teamMemberFormValues.role }
                    : membership,
                ),
              }
            : previousLoadState,
        );
        return null;
      },
      permissionGrants,
      hasPermission: (permission: PermissionKey) =>
        doesPersonHavePermission(signedInUser, permission, currentBusiness.id, permissionGrants),
      updatePermissionGrants: async (grantsByPermission: PermissionGrantsByPermission) => {
        try {
          await setPermissionGrantsInBusiness(currentBusiness.id, grantsByPermission);
        } catch (updateError) {
          return updateError instanceof Error ? updateError.message : "Couldn't save these permissions.";
        }
        setLoadState((previousLoadState) =>
          previousLoadState.status === "ready"
            ? {
                ...previousLoadState,
                permissionGrants: replacePermissionGrantsForBusiness(
                  previousLoadState.permissionGrants,
                  currentBusiness.id,
                  grantsByPermission,
                ),
              }
            : previousLoadState,
        );
        return null;
      },
      updateSignedInUserPhoto: async (photoFile: File | null) => {
        const previousPhotoPath =
          loadState.profiles.find((profile) => profile.id === signedInUser.id)?.avatar_path ?? null;
        try {
          const photoBlob = photoFile ? await shrinkProfilePhoto(photoFile) : null;
          const newPhotoPath = await replaceMyProfilePhoto(signedInUser.id, previousPhotoPath, photoBlob);
          const newPhotoUrlByPath = newPhotoPath ? await getProfilePhotoUrls([newPhotoPath]) : new Map<string, string>();
          setLoadState((previousLoadState) =>
            previousLoadState.status === "ready"
              ? {
                  ...previousLoadState,
                  profiles: previousLoadState.profiles.map((profile) =>
                    profile.id === signedInUser.id ? { ...profile, avatar_path: newPhotoPath } : profile,
                  ),
                  photoUrlByPath: new Map([...previousLoadState.photoUrlByPath, ...newPhotoUrlByPath]),
                }
              : previousLoadState,
          );
          return null;
        } catch (photoError) {
          return photoError instanceof Error ? photoError.message : "Couldn't save your photo.";
        }
      },
    };
  }, [loadState, selectedBusinessId, defaultBusinessId]);

  async function handleClickSignOut() {
    await signOut("live");
    router.replace("/login");
  }

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let isCancelled = false;

    async function loadSignedInUser() {
      if (!supabase) {
        setLoadState({ status: "not-configured" });
        return;
      }

      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        setLoadState({ status: "signed-out" });
        router.replace("/login");
        return;
      }

      // Signed in with a password but the code is still due. The session is kept.
      const { data: assuranceData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (getTwoFactorStep(assuranceData?.currentLevel, userData.user.factors, true) === "code") {
        setLoadState({ status: "signed-out" });
        router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        return;
      }

      const [profilesResult, membershipsResult, businessesResult, permissionGrantsResult, googleConnectionsResult] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("id, full_name, mention_handle, username, job_title, email, avatar_path, reports_to"),
          supabase.from("business_memberships").select("business_id, user_id, role"),
          supabase.from("businesses").select("id, slug, name, short_name").order("name"),
          supabase.from("permission_grants").select("business_id, user_id, permission"),
          supabase.rpc("list_google_calendar_connected_members"),
        ]);
      const loadError = profilesResult.error ?? membershipsResult.error ?? businessesResult.error ?? permissionGrantsResult.error;
      // The Google status is decoration: if it fails (for example, the function isn't deployed yet on a
      // test database), the team still loads and no calendar icons show. The reason goes to the console.
      if (googleConnectionsResult.error) {
        console.warn("Google Calendar status unavailable; team shows no calendar icons.", googleConnectionsResult.error.message);
      }

      if (isCancelled) {
        return;
      }
      if (loadError) {
        setLoadState({ status: "error", message: loadError.message });
        return;
      }

      const profileRows = profilesResult.data as ProfileRow[];
      const photoUrlByPath = await getProfilePhotoUrls(
        profileRows.flatMap((profileRow) => (profileRow.avatar_path ? [profileRow.avatar_path] : [])),
      );
      if (isCancelled) {
        return;
      }

      setLoadState({
        status: "ready",
        signedInUserId: userData.user.id,
        profiles: profileRows,
        photoUrlByPath,
        memberships: membershipsResult.data as BusinessMembershipRow[],
        businesses: businessesResult.data as BusinessRow[],
        permissionGrants: (permissionGrantsResult.data as PermissionGrantRow[]).map((permissionGrantRow) => ({
          businessId: permissionGrantRow.business_id,
          userId: permissionGrantRow.user_id,
          permission: permissionGrantRow.permission,
        })),
        googleCalendarConnectedUserIds: googleConnectionsResult.error
          ? []
          : (googleConnectionsResult.data as { user_id: string }[]).map((connectionRow) => connectionRow.user_id),
      });
    }

    void loadSignedInUser();

    const authSubscription = supabase?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        router.replace("/login");
      }
    });

    return () => {
      isCancelled = true;
      authSubscription?.data.subscription.unsubscribe();
    };
  }, [router]);

  if (loadState.status === "not-configured") {
    return (
      <LiveStatusMessage title="Live mode isn't set up">
        <p className="text-muted-foreground">
          Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in
          <code> .env</code> (see <code>.env.example</code>), or switch back to mock mode.
        </p>
      </LiveStatusMessage>
    );
  }

  if (loadState.status === "error") {
    return (
      <LiveStatusMessage title="Couldn't load your account">
        <p className="text-muted-foreground">{loadState.message}</p>
      </LiveStatusMessage>
    );
  }

  if (loadState.status === "ready" && !contextValue) {
    const signedInProfile = loadState.profiles.find(
      (profile) => profile.id === loadState.signedInUserId,
    );
    return (
      <LiveStatusMessage title="You're not in a business yet">
        <p className="text-muted-foreground">
          You&rsquo;re signed in as {signedInProfile?.email ?? signedInProfile?.full_name ?? "a new user"},
          but no business has added you yet. Ask a portal admin to give you access.
        </p>
        <Button variant="outline" className="w-fit" onClick={handleClickSignOut}>
          <LogOut aria-hidden />
          Sign out
        </Button>
      </LiveStatusMessage>
    );
  }

  if (!contextValue) {
    return (
      <main className="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
        Loading your account…
      </main>
    );
  }

  return <CurrentUserContext.Provider value={contextValue}>{children}</CurrentUserContext.Provider>;
}
