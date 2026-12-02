"use client";

import { type FormEvent, useState } from "react";
import AccessLogPeopleField from "@/components/forms/access-log-people-field";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ACCESS_LOG_TYPE_OPTIONS } from "@/constants/access-log";
import type { AccessLogFilterFormProps, AccessLogFilterValues, AccessLogType } from "@/types/access-log";

/** Dates, people and type for the access log. Any range; the page opens on the last 7 days. */
export default function AccessLogFilterForm({ initialValues, loadPeople, onSubmit }: AccessLogFilterFormProps) {
  const [filterValues, setFilterValues] = useState<AccessLogFilterValues>(initialValues);

  function handleChangeFilter(changes: Partial<AccessLogFilterValues>) {
    setFilterValues((previousValues) => ({ ...previousValues, ...changes }));
  }

  function handleSubmitFilterForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(filterValues);
  }

  return (
    <form onSubmit={handleSubmitFilterForm}>
      <FieldGroup className="sm:grid sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <Field>
          <FieldLabel htmlFor="access-log-from-date">From</FieldLabel>
          <Input
            id="access-log-from-date"
            type="date"
            value={filterValues.fromDate}
            onChange={(event) => handleChangeFilter({ fromDate: event.target.value })}
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="access-log-to-date">To</FieldLabel>
          <Input
            id="access-log-to-date"
            type="date"
            value={filterValues.toDate}
            onChange={(event) => handleChangeFilter({ toDate: event.target.value })}
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="access-log-people">People</FieldLabel>
          <AccessLogPeopleField
            id="access-log-people"
            fromDate={filterValues.fromDate}
            toDate={filterValues.toDate}
            selectedPeople={filterValues.people}
            loadPeople={loadPeople}
            onChange={(people) => handleChangeFilter({ people })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="access-log-type">Type</FieldLabel>
          <select
            id="access-log-type"
            className="h-9 rounded-md border bg-transparent px-3 text-sm"
            value={filterValues.type}
            onChange={(event) => handleChangeFilter({ type: event.target.value as AccessLogType | "" })}
          >
            <option value="">All types</option>
            {ACCESS_LOG_TYPE_OPTIONS.map((typeOption) => (
              <option key={typeOption.value} value={typeOption.value}>
                {typeOption.label}
              </option>
            ))}
          </select>
        </Field>
      </FieldGroup>
      <div className="mt-4 flex justify-end">
        <Button type="submit">Show activity</Button>
      </div>
    </form>
  );
}
