"use client";

import { useCurrentUser } from "@/components/current-user-provider";
import PersonPreview from "@/components/people/person-preview";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { findPersonByUniqueName } from "@/lib/people";
import { cn } from "@/lib/utils";
import type { PersonNameProps } from "@/types/person-preview";

// The same pause as Kanban card previews.
const PREVIEW_OPEN_DELAY_MS = 500;
const PREVIEW_CLOSE_DELAY_MS = 150;

/**
 * A person's name that opens their preview on a pause, click or Enter. It's plain text when we can't
 * tell who it is. Don't use it inside another button or link, such as a Kanban card or menu item.
 */
export default function PersonName({ name, personId, className }: PersonNameProps) {
  const { teamMembers } = useCurrentUser();

  const person = personId
    ? teamMembers.find((teamMember) => teamMember.id === personId)
    : findPersonByUniqueName(teamMembers, name);

  if (!person) {
    return <span className={className}>{name}</span>;
  }

  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={PREVIEW_OPEN_DELAY_MS}
        closeDelay={PREVIEW_CLOSE_DELAY_MS}
        className={cn(
          "inline rounded-sm text-left underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-ring data-popup-open:underline",
          className,
        )}
      >
        {name}
      </PopoverTrigger>
      <PopoverContent>
        <PersonPreview person={person} />
      </PopoverContent>
    </Popover>
  );
}
