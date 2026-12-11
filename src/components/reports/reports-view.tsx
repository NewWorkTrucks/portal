"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { getReportRecipients, requestWeeklyReportTest, saveReportRecipients } from "@/api/weekly-reports";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import ReportRecipientsForm from "@/components/forms/report-recipients-form";
import ReportRecipientsList from "@/components/reports/report-recipients-list";
import WeeklyReportTestForm from "@/components/forms/weekly-report-test-form";
import ReportSendLogSection from "@/components/reports/report-send-log-section";
import ReportTemplatesSection from "@/components/reports/report-templates-section";
import RequestErrorNotice from "@/components/request-error-notice";
import SettingsSection from "@/components/settings/settings-section";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DEFAULT_REPORTS_TAB, RECIPIENT_LISTS, REPORTS_TAB_PARAM, REPORTS_TABS } from "@/constants/reports-page";
import { describeRequestError } from "@/lib/request-error";
import type { RequestErrorDescription } from "@/types/request-error";
import type { ReportKind, ReportRecipient, ReportsTab, WeeklyReportTestValues } from "@/types/weekly-reports";

const EMPTY_RECIPIENTS_BY_REPORT: Record<ReportKind, ReportRecipient[]> = {
  daily: [],
  weekly: [],
};

function isReportsTab(value: string | null): value is ReportsTab {
  return REPORTS_TABS.some((reportsTab) => reportsTab.value === value);
}

/**
 * The Reports page for the current business: recipient lists (admins edit, others read), the email templates,
 * test sends and the send log, one tab each. Turn reports on under Portal features.
 */
export default function ReportsView() {
  const { currentUser, currentBusiness, teamMembers, signedInUser } = useCurrentUser();
  const { dataMode } = useDataMode();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isAdmin = currentUser.role === "admin";
  const [recipientsByReport, setRecipientsByReport] =
    useState<Record<ReportKind, ReportRecipient[]>>(EMPTY_RECIPIENTS_BY_REPORT);
  const [isLoadingRecipients, setIsLoadingRecipients] = useState(dataMode === "live");
  const [loadError, setLoadError] = useState<RequestErrorDescription | null>(null);
  const [sendLogRefreshKey, setSendLogRefreshKey] = useState(0);

  const requestedTab = searchParams.get(REPORTS_TAB_PARAM);
  const openTab: ReportsTab = isReportsTab(requestedTab) ? requestedTab : DEFAULT_REPORTS_TAB;
  const personOptions = teamMembers
    .filter((teamMember) => teamMember.businessIds.includes(currentBusiness.id))
    .map((teamMember) => ({ id: teamMember.id, name: teamMember.name }));

  useEffect(() => {
    if (dataMode !== "live") {
      return;
    }
    let isCancelled = false;
    Promise.all([getReportRecipients("daily"), getReportRecipients("weekly")])
      .then(([dailyRecipients, weeklyRecipients]) => {
        if (!isCancelled) {
          setRecipientsByReport({
            daily: dailyRecipients,
            weekly: weeklyRecipients,
          });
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
  }, [dataMode]);

  // The open tab lives in the address, so a link or the back button opens the same tab.
  function handleChangeTab(nextTab: ReportsTab) {
    const nextSearchParams = new URLSearchParams(searchParams.toString());
    nextSearchParams.set(REPORTS_TAB_PARAM, nextTab);
    router.replace(`${pathname}?${nextSearchParams.toString()}`, {
      scroll: false,
    });
  }

  async function handleSaveRecipients(
    reportKind: ReportKind,
    nextRecipients: ReportRecipient[],
  ): Promise<string | null> {
    const saveErrorMessage = await saveReportRecipients(reportKind, nextRecipients);
    if (!saveErrorMessage) {
      setRecipientsByReport((previousRecipients) => ({
        ...previousRecipients,
        [reportKind]: nextRecipients,
      }));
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
    <>
      <header className="min-w-0">
        <h1 className="text-xl font-semibold">Reports · {currentBusiness.shortName}</h1>
        <p className="text-sm text-muted-foreground">
          Daily and weekly report emails: who gets them, what they say, and what went out.
        </p>
      </header>

      <Tabs value={openTab} onValueChange={(nextTab) => handleChangeTab(nextTab as ReportsTab)}>
        <TabsList className="w-full overflow-x-auto sm:w-fit">
          {REPORTS_TABS.map((reportsTab) => (
            <TabsTrigger key={reportsTab.value} value={reportsTab.value}>
              <reportsTab.Icon aria-hidden />
              {reportsTab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Kept mounted so unsaved recipient, template and test edits survive a tab switch. */}
        <TabsContent value="recipients" keepMounted>
          {!isAdmin && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Lock aria-hidden className="size-4 shrink-0" />
              Only admins can change who gets these reports. Ask an admin to add or remove someone.
            </p>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            {RECIPIENT_LISTS.map((recipientList) => (
              <SettingsSection
                key={recipientList.reportKind}
                title={recipientList.title}
                description={recipientList.description}
              >
                {isLoadingRecipients && <p className="text-sm text-muted-foreground">Loading recipients…</p>}
                {loadError && <RequestErrorNotice error={loadError} />}
                {!isLoadingRecipients && !loadError && isAdmin && (
                  <ReportRecipientsForm
                    key={`${dataMode}-${recipientList.reportKind}`}
                    initialRecipients={recipientsByReport[recipientList.reportKind]}
                    onSubmit={(nextRecipients) => handleSaveRecipients(recipientList.reportKind, nextRecipients)}
                  />
                )}
                {!isLoadingRecipients && !loadError && !isAdmin && (
                  <ReportRecipientsList recipients={recipientsByReport[recipientList.reportKind]} />
                )}
              </SettingsSection>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="templates" keepMounted>
          <ReportTemplatesSection />
        </TabsContent>

        <TabsContent value="testing" keepMounted>
          <SettingsSection
            title="Send a test"
            description="Send one of the report emails to a company address to check it. The test is marked [Test] and shows in the send log. Scheduled emails are not affected."
          >
            <WeeklyReportTestForm
              key={currentBusiness.id}
              personOptions={personOptions}
              defaultToEmail={signedInUser.email ?? ""}
              onSubmit={handleSubmitTest}
            />
          </SettingsSection>
        </TabsContent>

        {/* Not kept mounted: the log reloads each time its tab opens. */}
        <TabsContent value="send-log">
          <ReportSendLogSection refreshKey={sendLogRefreshKey} />
        </TabsContent>
      </Tabs>
    </>
  );
}
