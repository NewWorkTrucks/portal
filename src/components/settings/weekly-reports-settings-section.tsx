"use client";

import { useEffect, useState } from "react";
import { getReportRecipients, requestWeeklyReportTest, saveReportRecipients } from "@/api/weekly-reports";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import ReportRecipientsForm from "@/components/forms/report-recipients-form";
import WeeklyReportTestForm from "@/components/forms/weekly-report-test-form";
import SettingsSection from "@/components/settings/settings-section";
import type { ReportKind, ReportRecipient, WeeklyReportTestValues } from "@/types/weekly-reports";

const RECIPIENT_LISTS: { reportKind: ReportKind; title: string; description: string }[] = [
  {
    reportKind: "daily",
    title: "Daily report recipients",
    description: "Who gets the daily report by email. Admins only.",
  },
  {
    reportKind: "weekly",
    title: "Weekly report recipients",
    description:
      "Each Friday and Monday, these people get one combined email for the business: totals, then each person's section. Admins only.",
  },
];

const EMPTY_RECIPIENTS_BY_REPORT: Record<ReportKind, ReportRecipient[]> = { daily: [], weekly: [] };

/**
 * Reports for the current business: the daily and weekly recipient lists (admins only) and test sends
 * (Portal settings permission). Turn weekly reports on under Portal features.
 */
export default function WeeklyReportsSettingsSection() {
  const { currentUser, currentBusiness, teamMembers, signedInUser } = useCurrentUser();
  const { dataMode } = useDataMode();

  const isAdmin = currentUser.role === "admin";
  const [recipientsByReport, setRecipientsByReport] =
    useState<Record<ReportKind, ReportRecipient[]>>(EMPTY_RECIPIENTS_BY_REPORT);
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
    Promise.all([getReportRecipients("daily"), getReportRecipients("weekly")])
      .then(([dailyRecipients, weeklyRecipients]) => {
        if (!isCancelled) {
          setRecipientsByReport({ daily: dailyRecipients, weekly: weeklyRecipients });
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

  async function handleSaveRecipients(reportKind: ReportKind, nextRecipients: ReportRecipient[]): Promise<string | null> {
    const saveErrorMessage = await saveReportRecipients(reportKind, nextRecipients);
    if (!saveErrorMessage) {
      setRecipientsByReport((previousRecipients) => ({ ...previousRecipients, [reportKind]: nextRecipients }));
    }
    return saveErrorMessage;
  }

  function handleSubmitTest(testValues: WeeklyReportTestValues): Promise<string | null> {
    return requestWeeklyReportTest(currentBusiness.id, testValues);
  }

  return (
    <div className="flex flex-col gap-6">
      {isAdmin &&
        RECIPIENT_LISTS.map((recipientList) => (
          <SettingsSection
            key={recipientList.reportKind}
            title={`${recipientList.title} · ${currentBusiness.shortName}`}
            description={recipientList.description}
          >
            {isLoadingRecipients && <p className="text-sm text-muted-foreground">Loading recipients…</p>}
            {loadErrorMessage && (
              <p role="alert" className="text-sm text-destructive">
                {loadErrorMessage}
              </p>
            )}
            {!isLoadingRecipients && !loadErrorMessage && (
              <ReportRecipientsForm
                key={`${dataMode}-${recipientList.reportKind}`}
                initialRecipients={recipientsByReport[recipientList.reportKind]}
                onSubmit={(nextRecipients) => handleSaveRecipients(recipientList.reportKind, nextRecipients)}
              />
            )}
          </SettingsSection>
        ))}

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
