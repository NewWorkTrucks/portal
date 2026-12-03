"use client";

import { ChevronDown, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import UserAvatar from "@/components/user-avatar";
import { toggleListValue } from "@/lib/kanban-filters";
import { cn } from "@/lib/utils";
import type { TeamMember } from "@/types/team";
import type { MeetingRecordFilters } from "@/types/meeting-record";

type PastMeetingsFiltersProps = {
  filters: MeetingRecordFilters;
  teamMembers: TeamMember[];
  onChange: (nextFilters: MeetingRecordFilters) => void;
};

/** Date range and people for past meetings. Applies as soon as it changes. */
export default function PastMeetingsFilters({ filters, teamMembers, onChange }: PastMeetingsFiltersProps) {
  const selectedPeople = teamMembers.filter((teamMember) => filters.personIds.includes(teamMember.id));
  const peopleLabel =
    selectedPeople.length === 0
      ? "Everyone"
      : selectedPeople.length === 1
        ? selectedPeople[0].name
        : `${selectedPeople.length} people`;

  function handleChangeDate(fieldName: "fromDate" | "toDate", dateValue: string) {
    onChange({ ...filters, [fieldName]: dateValue });
  }

  function handleTogglePerson(personId: string) {
    onChange({ ...filters, personIds: toggleListValue(filters.personIds, personId) });
  }

  return (
    <FieldGroup className="sm:grid sm:grid-cols-3 sm:gap-4">
      <Field>
        <FieldLabel htmlFor="past-meetings-from-date">From</FieldLabel>
        <Input
          id="past-meetings-from-date"
          type="date"
          value={filters.fromDate}
          max={filters.toDate}
          onChange={(event) => handleChangeDate("fromDate", event.target.value)}
          required
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="past-meetings-to-date">To</FieldLabel>
        <Input
          id="past-meetings-to-date"
          type="date"
          value={filters.toDate}
          min={filters.fromDate}
          onChange={(event) => handleChangeDate("toDate", event.target.value)}
          required
        />
      </Field>
      <Field>
        <FieldLabel>Person</FieldLabel>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                className={cn("justify-between", selectedPeople.length > 0 && "border-primary/50 bg-primary/5")}
              />
            }
          >
            <Users aria-hidden />
            <span className="truncate">{peopleLabel}</span>
            <ChevronDown aria-hidden className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-80 w-56">
            {teamMembers.map((teamMember) => (
              <DropdownMenuCheckboxItem
                key={teamMember.id}
                checked={filters.personIds.includes(teamMember.id)}
                onCheckedChange={() => handleTogglePerson(teamMember.id)}
              >
                <UserAvatar name={teamMember.name} size="sm" />
                {teamMember.name}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </Field>
    </FieldGroup>
  );
}
