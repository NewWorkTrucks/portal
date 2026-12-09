"use client";

import { useEffect, useState } from "react";
import { getWeeklyReportRecipients, requestWeeklyReportTest, saveWeeklyReportRecipients } from "@/api/weekly-reports";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import WeeklyReportRecipientsForm from "@/components/forms/weekly-report-recipients-form";
import WeeklyReportTestForm from "@/components/forms/weekly-report-test-form";
import SettingsSection from "@/components/settings/settings-section";
import type { WeeklyReportRecipient, WeeklyReportTestValues } from "@/types/weekly-reports";

/**
 * Weekly reports for the current business. Friday evening: what each person finished. Monday morning:
 * their priorities. Turn the feature on under Portal features. Recipients are admin-only; testing needs
 * the Portal settings permission.
 */
export default function WeeklyReportsSettingsSection() {
  const { currentUser, currentBusiness, teamMembers, signedInUser } = useCurrentUser();
  const { dataMode } = useDataMode();

  const isAdmin = currentUser.role === "admin";
  const [weeklyReportRecipients, setWeeklyReportRecipients] = useState<WeeklyReportRecipient[]>([]);
  const [isLoadingRecipients, setIsLoadingRecipients] = useState(dataMode === "live" && isAdmin);
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | null>(null);

  const personOptions = teamMembers
    .filter((teamMember) => teamMember.businessIds.includes(currentBusiness.id))
    .map((teamMember) => ({ id: teamMember.id, name: teamMember.name }));

  useEffect(() => {
    if (dataMode !== "live" || !isAdmin) {
      return;
    }
    let isCancelled = false;
    getWeeklyReportRecipients()
      .then((loadedRecipients) => {
        if (!isCancelled) {
          setWeeklyReportRecipients(loadedRecipients);
        }
      })
      .catch((loadError: Error) => {
        if (!isCancelled) {
          setLoadErrorMessage(`Couldn't load the recipients: ${loadError.message}`);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingRecipients(false);
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [dataMode, isAdmin]);

  async function handleSaveRecipients(nextRecipients: WeeklyReportRecipient[]): Promise<string | null> {
    const saveErrorMessage = await saveWeeklyReportRecipients(nextRecipients);
    if (!saveErrorMessage) {
      setWeeklyReportRecipients(nextRecipients);
    }
    return saveErrorMessage;
  }

  function handleSubmitTest(testValues: WeeklyReportTestValues): Promise<string | null> {
    return requestWeeklyReportTest(currentBusiness.id, testValues);
  }

  return (
    <div className="flex flex-col gap-6">
      {isAdmin && (
        <SettingsSection
          title={`Leadership recipients · ${currentBusiness.shortName}`}
          description="Each Friday and Monday, these people get one combined email for the business: totals, then each person's section. Admins only."
        >
          {isLoadingRecipients && <p className="text-sm text-muted-foreground">Loading recipients…</p>}
          {loadErrorMessage && (
            <p role="alert" className="text-sm text-destructive">
              {loadErrorMessage}
            </p>
          )}
          {!isLoadingRecipients && !loadErrorMessage && (
            <WeeklyReportRecipientsForm
              key={dataMode}
              initialRecipients={weeklyReportRecipients}
              onSubmit={handleSaveRecipients}
            />
          )}
        </SettingsSection>
      )}

      <SettingsSection
        title={`Testing · ${currentBusiness.shortName}`}
        description="Send one of the weekly emails to a company address to check it. The test is marked [Test] and logged. Scheduled emails are not affected."
      >
        <WeeklyReportTestForm
          key={currentBusiness.id}
          personOptions={personOptions}
          defaultToEmail={signedInUser.email ?? ""}
          onSubmit={handleSubmitTest}
        />
      </SettingsSection>
    </div>
  );
}
