"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import StandInForm from "@/components/forms/stand-in-form";
import SettingsSection from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import UserAvatar from "@/components/user-avatar";
import { useStandIns } from "@/hooks/use-stand-ins";
import { getCentralToday } from "@/lib/daily-tasks";
import { formatKanbanDate } from "@/lib/kanban";

/** "I'm away": who approves your cards while you're out. Admins can set it for someone else. */
export default function StandInSettingsSection() {
  const { currentUser, teamMembers } = useCurrentUser();
  const { isAvailable, standIns, saveStandIn } = useStandIns();
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [formResetCount, setFormResetCount] = useState(0);

  // TODO: Show in live mode too once stand-ins are saved in the database.
  if (!isAvailable) {
    return null;
  }

  const today = getCentralToday();
  const colleagues = teamMembers.filter((member) =>
    member.businessIds.some((businessId) => currentUser.businessIds.includes(businessId)),
  );
  const personName = (currentUser.role === "admin" && selectedName) || currentUser.name;
  const person = teamMembers.find((member) => member.name === personName);
  const candidateNames = teamMembers
    .filter((member) => member.name !== personName)
    .filter((member) => member.businessIds.some((businessId) => person?.businessIds.includes(businessId)))
    .map((member) => member.name);
  const savedStandIn = standIns.find((standIn) => standIn.userName === personName && standIn.endsOn >= today);

  return (
    <SettingsSection
      title="I'm away"
      description="Someone else can approve or return the cards waiting on you. Your own cards stay yours."
    >
      {currentUser.role === "admin" && (
        <Field className="max-w-60">
          <FieldLabel htmlFor="stand-in-for">For</FieldLabel>
          <Select value={personName} onValueChange={setSelectedName}>
            <SelectTrigger id="stand-in-for" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {colleagues.map((member) => (
                <SelectItem key={member.name} value={member.name}>
                  <UserAvatar name={member.name} className="size-4" />
                  {member.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      {savedStandIn && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/60 px-3 py-2 text-sm">
          <p>
            {savedStandIn.standInName} approves for {personName}, {formatKanbanDate(savedStandIn.startsOn)} to{" "}
            {formatKanbanDate(savedStandIn.endsOn)}.
          </p>
          <Button size="sm" variant="outline" onClick={() => saveStandIn(personName, null)}>
            <Trash2 aria-hidden />
            End now
          </Button>
        </div>
      )}
      <StandInForm
        key={`${personName}-${savedStandIn?.standInName}-${savedStandIn?.endsOn}-${formResetCount}`}
        initialValues={savedStandIn ?? { startsOn: today, endsOn: "", standInName: "" }}
        candidateNames={candidateNames}
        today={today}
        onSubmit={(values) => saveStandIn(personName, { ...values, userName: personName })}
        onCancel={() => setFormResetCount((count) => count + 1)}
      />
    </SettingsSection>
  );
}
