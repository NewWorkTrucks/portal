"use client";

import { Copy, KanbanSquare, Mail, Network } from "lucide-react";
import Link from "next/link";
import { useCurrentUser } from "@/components/current-user-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { PopoverTitle } from "@/components/ui/popover";
import UserAvatar from "@/components/user-avatar";
import { KANBAN_ROLE_DEFINITIONS } from "@/constants/kanban-role-capabilities";
import { useBoardBusinesses } from "@/hooks/use-board-businesses";
import { findPersonByUniqueName, getPersonCardsHref } from "@/lib/people";
import { showErrorToast, showSuccessToast } from "@/lib/toast";
import type { PersonPreviewProps } from "@/types/person-preview";

/**
 * Who someone is and how to reach them. Shows only what Settings > Team and access already does.
 * No card counts or streaks: members can't see everyone's cards, and streaks are private.
 */
export default function PersonPreview({ person }: PersonPreviewProps) {
  const { currentUser, teamMembers } = useCurrentUser();
  const boardBusinesses = useBoardBusinesses();

  const managerName = teamMembers.find((teamMember) => teamMember.id === person.reportsToId)?.name;
  // Members can't see everyone's cards, so the list would be incomplete. The board filters by name,
  // so a shared name would mix two people's cards.
  const canSeeCards =
    KANBAN_ROLE_DEFINITIONS[currentUser.role].capabilities.canViewAllCards &&
    boardBusinesses.some((boardBusiness) => person.businessIds.includes(boardBusiness.id)) &&
    findPersonByUniqueName(teamMembers, person.name)?.id === person.id;

  async function handleClickCopyEmail(email: string) {
    try {
      await navigator.clipboard.writeText(email);
      showSuccessToast("Email copied");
    } catch {
      showErrorToast("Your browser blocked copying", {
        description: "Select the email in the preview and copy it instead.",
      });
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <UserAvatar name={person.name} size="lg" />
        <div className="min-w-0">
          <PopoverTitle className="text-sm font-medium break-words">{person.name}</PopoverTitle>
          {person.jobTitle && <p className="break-words text-muted-foreground">{person.jobTitle}</p>}
        </div>
      </div>

      {(managerName || person.email) && (
        <ul className="flex flex-col gap-1 text-muted-foreground">
          {managerName && (
            <li className="flex items-center gap-1.5">
              <Network aria-hidden className="size-3 shrink-0" />
              Reports to {managerName}
            </li>
          )}
          {person.email && (
            <li className="flex items-center gap-1.5">
              <Mail aria-hidden className="size-3 shrink-0" />
              <span className="min-w-0 break-all select-text">{person.email}</span>
            </li>
          )}
        </ul>
      )}

      {(person.email || canSeeCards) && (
        <div className="flex flex-wrap gap-2 border-t pt-3">
          {person.email && (
            <Button variant="outline" size="sm" onClick={() => void handleClickCopyEmail(person.email ?? "")}>
              <Copy aria-hidden />
              Copy email
            </Button>
          )}
          {canSeeCards && (
            <Link href={getPersonCardsHref(person.id)} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <KanbanSquare aria-hidden />
              See cards
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
