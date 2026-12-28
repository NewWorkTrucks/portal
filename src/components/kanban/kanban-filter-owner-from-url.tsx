"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useKanbanIdentity } from "@/components/kanban/kanban-identity-provider";
import { KANBAN_OWNER_PARAM } from "@/constants/kanban-filters";
import type { KanbanFilterOwnerFromUrlProps } from "@/types/kanban-filters";

/**
 * Filters the board to the person in ?owner= (from See cards in a person's preview), then removes it
 * from the URL. Rendered inside <Suspense> so the rest of the board can prerender.
 */
export default function KanbanFilterOwnerFromUrl({ onFilterOwner }: KanbanFilterOwnerFromUrlProps) {
  const { teamMembers } = useKanbanIdentity();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const ownerId = searchParams.get(KANBAN_OWNER_PARAM);

  useEffect(() => {
    if (!ownerId) {
      return;
    }
    const owner = teamMembers.find((teamMember) => teamMember.id === ownerId);
    if (owner) {
      onFilterOwner(owner.name);
    }
    router.replace(pathname, { scroll: false });
  }, [ownerId, teamMembers, onFilterOwner, router, pathname]);

  return null;
}
