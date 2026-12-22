"use client";

import { Ellipsis, Pencil, ShieldOff } from "lucide-react";
import { useEffect, useState } from "react";
import { getTwoFactorEnrolledUserIds, resetTeamMemberTwoFactor } from "@/api/two-factor";
import { useDataMode } from "@/components/data-mode-provider";
import { useCurrentUser } from "@/components/current-user-provider";
import TeamMemberForm from "@/components/forms/team-member-form";
import SettingsSection from "@/components/settings/settings-section";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import UserAvatar from "@/components/user-avatar";
import GoogleCalendarIcon from "@/components/google-calendar-icon";
import { KANBAN_ROLE_DEFINITIONS } from "@/constants/kanban-role-capabilities";
import { showRequestErrorToast, showSuccessToast } from "@/lib/toast";
import type { TeamMember, TeamMemberFormValues } from "@/types/team";

/**
 * Admins only: who is in the current business, their roles and who they report to (G3). Admins can
 * edit each person's name, job title, manager and role here. Adding people and removing access stay
 * with the development lead for now.
 */
export default function TeamSettingsSection() {
  const { teamMembers, currentBusiness, currentUser, updateTeamMember, hasPermission } = useCurrentUser();
  const { dataMode } = useDataMode();
  const [editingTeamMember, setEditingTeamMember] = useState<TeamMember | null>(null);
  const [resettingTeamMember, setResettingTeamMember] = useState<TeamMember | null>(null);
  // Null until loaded, and in mock mode, so no badges show.
  const [enrollment, setEnrollment] = useState<{ businessId: string; userIds: string[] } | null>(null);
  const canSeeTwoFactor = dataMode === "live" && hasPermission("people");

  useEffect(() => {
    if (!canSeeTwoFactor) {
      return;
    }
    let isCancelled = false;
    getTwoFactorEnrolledUserIds(currentBusiness.id)
      .then((userIds) => {
        if (!isCancelled) {
          setEnrollment({ businessId: currentBusiness.id, userIds });
        }
      })
      .catch((loadError: unknown) => showRequestErrorToast(loadError, "check who has set up two-factor sign-in"));
    return () => {
      isCancelled = true;
    };
  }, [canSeeTwoFactor, currentBusiness.id]);

  if (!hasPermission("people")) {
    return null;
  }

  // Teammates with Google Calendar connected come first, then everyone else; each group sorted by name.
  const businessMembers = teamMembers
    .filter((teamMember) => teamMember.businessIds.includes(currentBusiness.id))
    .sort(
      (first, second) =>
        Number(second.googleCalendarConnected ?? false) - Number(first.googleCalendarConnected ?? false) ||
        first.name.localeCompare(second.name),
    );

  function handleChangeEditDialogOpen(isOpen: boolean) {
    if (!isOpen) {
      setEditingTeamMember(null);
    }
  }

  async function handleClickConfirmReset() {
    const teamMember = resettingTeamMember;
    if (!teamMember) {
      return;
    }
    setResettingTeamMember(null);
    try {
      const removedCount = await resetTeamMemberTwoFactor(teamMember.id);
      setEnrollment((previous) =>
        previous ? { ...previous, userIds: previous.userIds.filter((userId) => userId !== teamMember.id) } : previous,
      );
      showSuccessToast(
        removedCount === 0 ? "There was nothing to reset" : `Two-factor sign-in reset for ${teamMember.name}`,
      );
    } catch (resetError) {
      showRequestErrorToast(resetError, "reset their two-factor sign-in");
    }
  }

  async function handleSubmitTeamMember(teamMemberFormValues: TeamMemberFormValues) {
    if (!editingTeamMember) {
      return null;
    }
    const errorMessage = await updateTeamMember(editingTeamMember.id, teamMemberFormValues);
    if (!errorMessage) {
      setEditingTeamMember(null);
    }
    return errorMessage;
  }

  return (
    <SettingsSection
      title={`Team and access · ${currentBusiness.shortName}`}
      description="Everyone in this business and their role. Use the menu beside a person to change their name, title, manager or role."
    >
      <ul className="flex flex-col divide-y">
        {businessMembers.map((teamMember) => (
          <li key={teamMember.id} className="flex flex-wrap items-center gap-3 py-2.5 first:pt-0 last:pb-0">
            <UserAvatar name={teamMember.name} />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
                <span className="truncate">{teamMember.name}</span>
                {teamMember.googleCalendarConnected && <GoogleCalendarIcon className="size-4 shrink-0" />}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {[teamMember.jobTitle, teamMember.email].filter(Boolean).join(" · ") || "No job title"}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                Reports to {teamMembers.find((manager) => manager.id === teamMember.reportsToId)?.name ?? "nobody yet"}
              </span>
            </div>
            <Badge variant="secondary" title={KANBAN_ROLE_DEFINITIONS[teamMember.role].description}>
              {KANBAN_ROLE_DEFINITIONS[teamMember.role].label}
            </Badge>
            {enrollment?.businessId === currentBusiness.id && (
              <Badge variant="outline">
                {enrollment.userIds.includes(teamMember.id) ? "2FA set up" : "2FA not set up"}
              </Badge>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="outline" size="icon-sm" aria-label={`Actions for ${teamMember.name}`} />}
              >
                <Ellipsis aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setEditingTeamMember(teamMember)}>
                  <Pencil aria-hidden />
                  Edit
                </DropdownMenuItem>
                {dataMode === "live" && currentUser.role === "admin" && (
                  <DropdownMenuItem variant="destructive" onClick={() => setResettingTeamMember(teamMember)}>
                    <ShieldOff aria-hidden />
                    Reset 2FA
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        ))}
      </ul>

      <AlertDialog
        open={resettingTeamMember !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setResettingTeamMember(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset 2FA for {resettingTeamMember?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Their authenticator is removed. They set it up again at their next sign-in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => void handleClickConfirmReset()}>
              Reset 2FA
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={editingTeamMember !== null} onOpenChange={handleChangeEditDialogOpen}>
        <DialogContent>
          {editingTeamMember && (
            <>
              <DialogHeader>
                <DialogTitle>Edit {editingTeamMember.name}</DialogTitle>
                <DialogDescription>
                  Name, job title and manager apply everywhere they work. The role applies to {currentBusiness.shortName}{" "}
                  only.
                </DialogDescription>
              </DialogHeader>
              <TeamMemberForm
                key={editingTeamMember.id}
                initialValues={{
                  fullName: editingTeamMember.name,
                  jobTitle: editingTeamMember.jobTitle,
                  reportsToId: editingTeamMember.reportsToId ?? "",
                  role: editingTeamMember.role,
                }}
                managerOptions={businessMembers
                  .filter((teamMember) => teamMember.id !== editingTeamMember.id)
                  .map((teamMember) => ({ id: teamMember.id, name: teamMember.name }))}
                onSubmit={handleSubmitTeamMember}
                onCancel={() => setEditingTeamMember(null)}
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </SettingsSection>
  );
}
