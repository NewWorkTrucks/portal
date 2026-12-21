"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import TeamMemberForm from "@/components/forms/team-member-form";
import SettingsSection from "@/components/settings/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import UserAvatar from "@/components/user-avatar";
import GoogleCalendarIcon from "@/components/google-calendar-icon";
import { KANBAN_ROLE_DEFINITIONS } from "@/constants/kanban-role-capabilities";
import type { TeamMember, TeamMemberFormValues } from "@/types/team";

/**
 * Admins only: who is in the current business, their roles and who they report to (G3). Admins can
 * edit each person's name, job title, manager and role here. Adding people and removing access stay
 * with the development lead for now.
 */
export default function TeamSettingsSection() {
  const { teamMembers, currentBusiness, updateTeamMember, hasPermission } = useCurrentUser();
  const [editingTeamMember, setEditingTeamMember] = useState<TeamMember | null>(null);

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
      description="Everyone in this business and their role. Select Edit to change someone's name, title, manager or role."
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
            <Button variant="outline" size="sm" onClick={() => setEditingTeamMember(teamMember)}>
              <Pencil aria-hidden />
              Edit
            </Button>
          </li>
        ))}
      </ul>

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
