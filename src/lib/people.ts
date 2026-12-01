import { KANBAN_OWNER_PARAM } from "@/constants/kanban-filters";
import type { TeamMember } from "@/types/team";

/** The only person with this name. Undefined when nobody has it, or when people share it and we can't tell which is meant. */
export function findPersonByUniqueName(teamMembers: readonly TeamMember[], name: string): TeamMember | undefined {
  const matchingPeople = teamMembers.filter((teamMember) => teamMember.name === name);
  return matchingPeople.length === 1 ? matchingPeople[0] : undefined;
}

/** Opens the board filtered to one person's cards. Uses their id, so no name goes in the link. */
export function getPersonCardsHref(personId: string): string {
  return `/kanban?${KANBAN_OWNER_PARAM}=${encodeURIComponent(personId)}`;
}
