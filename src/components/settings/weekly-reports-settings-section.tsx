"use client";

import { useEffect, useState } from "react";
import { getReportRecipients, requestWeeklyReportTest, saveReportRecipients } from "@/api/weekly-reports";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import ReportRecipientsForm from "@/components/forms/report-recipients-form";
import WeeklyReportTestForm from "@/components/forms/weekly-report-test-form";
import ReportSendLogSection from "@/components/settings/report-send-log-section";
import ReportTemplatesSettingsSection from "@/components/settings/report-templates-settings-section";
import RequestErrorNotice from "@/components/request-error-notice";
import SettingsSection from "@/components/settings/settings-section";
import { describeRequestError } from "@/lib/request-error";
import type { RequestErrorDescription } from "@/types/request-error";
import type { ReportKind, ReportRecipient, WeeklyReportTestValues } from "@/types/weekly-reports";

const RECIPIENT_LISTS: { reportKind: ReportKind; title: string; description: string }[] = [
  {
    reportKind: "daily",
    title: "Daily report recipients",
    description: "Monday to Thursday at 6:30 PM, these people get the team's daily report, on top of each person's own. Admins only.",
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
 * Reports for the current business: the email templates, the send log, the daily and weekly recipient
 * lists (admins only) and test sends (Portal settings permission). Turn reports on under Portal features.
 */
export default function WeeklyReportsSettingsSection() {
  const { currentUser, currentBusiness, teamMembers, signedInUser } = useCurrentUser();
  const { dataMode } = useDataMode();

  const isAdmin = currentUser.role === "admin";
  const [recipientsByReport, setRecipientsByReport] =
    useState<Record<ReportKind, ReportRecipient[]>>(EMPTY_RECIPIENTS_BY_REPORT);
  const [isLoadingRecipients, setIsLoadingRecipients] = useState(dataMode === "live" && isAdmin);
  const [loadError, setLoadError] = useState<RequestErrorDescription | null>(null);
  const [sendLogRefreshKey, setSendLogRefreshKey] = useState(0);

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
      .catch((recipientLoadError: unknown) => {
        if (!isCancelled) {
          setLoadError(describeRequestError(recipientLoadError, "load the report recipients"));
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

  async function handleSubmitTest(testValues: WeeklyReportTestValues): Promise<string | null> {
    const testErrorMessage = await requestWeeklyReportTest(currentBusiness.id, testValues);
    if (!testErrorMessage) {
      setSendLogRefreshKey((previousKey) => previousKey + 1);
    }
    return testErrorMessage;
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
            {loadError && <RequestErrorNotice error={loadError} />}
            {!isLoadingRecipients && !loadError && (
              <ReportRecipientsForm
                key={`${dataMode}-${recipientList.reportKind}`}
                initialRecipients={recipientsByReport[recipientList.reportKind]}
                onSubmit={(nextRecipients) => handleSaveRecipients(recipientList.reportKind, nextRecipients)}
              />
            )}
          </SettingsSection>
        ))}

      <ReportTemplatesSettingsSection />

      <ReportSendLogSection refreshKey={sendLogRefreshKey} />

      <SettingsSection
        title={`Testing · ${currentBusiness.shortName}`}
        description="Send one of the report emails to a company address to check it. The test is marked [Test] and logged. Scheduled emails are not affected."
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
