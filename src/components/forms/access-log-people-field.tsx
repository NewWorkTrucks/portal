"use client";

import { ChevronDown, Users, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import UserAvatar from "@/components/user-avatar";
import { showRequestErrorToast } from "@/lib/toast";
import type { AccessLogPeopleFieldProps, AccessLogPerson } from "@/types/access-log";

const MAX_NAMES_SHOWN = 2;

/** Picks any number of people from everyone with activity between the dates. None means everyone. */
export default function AccessLogPeopleField({
  id,
  fromDate,
  toDate,
  selectedPeople,
  loadPeople,
  onChange,
}: AccessLogPeopleFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  // Null while loading.
  const [availablePeople, setAvailablePeople] = useState<AccessLogPerson[] | null>(null);

  const matchingPeople = useMemo(
    () =>
      (availablePeople ?? []).filter((person) => person.name.toLowerCase().includes(searchText.trim().toLowerCase())),
    [availablePeople, searchText],
  );

  const summary =
    selectedPeople.length === 0
      ? "Everyone"
      : selectedPeople.length > MAX_NAMES_SHOWN
        ? `${selectedPeople.length} people`
        : selectedPeople.map((person) => person.name).join(", ");

  function handleClickPerson(person: AccessLogPerson) {
    const isSelected = selectedPeople.some((selectedPerson) => selectedPerson.userId === person.userId);
    onChange(
      isSelected
        ? selectedPeople.filter((selectedPerson) => selectedPerson.userId !== person.userId)
        : [...selectedPeople, person],
    );
  }

  useEffect(() => {
    if (!isOpen || !fromDate || !toDate) {
      return;
    }
    let isCancelled = false;
    loadPeople(fromDate, toDate)
      .then((people) => {
        if (!isCancelled) {
          setAvailablePeople(people);
        }
      })
      .catch((loadError: unknown) => {
        if (!isCancelled) {
          setAvailablePeople([]);
          showRequestErrorToast(loadError, "load the people list");
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [isOpen, fromDate, toDate, loadPeople]);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger render={<Button id={id} type="button" variant="outline" className="h-9 w-full justify-between" />}>
        <span className="flex min-w-0 items-center gap-2">
          <Users aria-hidden />
          <span className="truncate">{summary}</span>
        </span>
        <ChevronDown aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-64 flex-col gap-2">
        <Input
          type="search"
          aria-label="Search people"
          placeholder="Search people"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        {availablePeople === null ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : matchingPeople.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nobody with activity in these dates matches.</p>
        ) : (
          <ul className="flex max-h-60 flex-col overflow-y-auto">
            {matchingPeople.map((person) => (
              <li key={person.userId}>
                <label className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 text-sm hover:bg-muted">
                  <input
                    type="checkbox"
                    className="accent-primary"
                    checked={selectedPeople.some((selectedPerson) => selectedPerson.userId === person.userId)}
                    onChange={() => handleClickPerson(person)}
                  />
                  <UserAvatar name={person.name} className="size-5" />
                  <span className="truncate">{person.name}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
        {selectedPeople.length > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange([])}>
            <X aria-hidden />
            Clear, show everyone
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
