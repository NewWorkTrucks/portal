"use client";

import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { getCompanyDaysOff, setCompanyDayOff } from "@/api/company-days-off";
import { useCurrentUser } from "@/components/current-user-provider";
import CompanyDayOffForm from "@/components/forms/company-day-off-form";
import SettingsSection from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import { addDaysToIsoDate, getCentralToday } from "@/lib/daily-tasks";
import { showRequestErrorToast } from "@/lib/toast";
import type { CompanyDayOff, CompanyDayOffFormValues } from "@/types/company-days-off";

const DAYS_BACK = 30;
const DAYS_AHEAD = 60;
const COMPANY_DAY_OFF_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatCompanyDayOffDate(workday: string): string {
  return COMPANY_DAY_OFF_DATE_FORMATTER.format(new Date(`${workday}T00:00:00Z`));
}

/** Admins only: marks weekdays as company days off for everyone in the current business. */
export default function CompanyDaysOffSettingsSection() {
  const { currentUser, currentBusiness } = useCurrentUser();
  const [companyDaysOff, setCompanyDaysOff] = useState<CompanyDayOff[]>([]);
  const [removingWorkday, setRemovingWorkday] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  const today = getCentralToday();
  const minWorkday = addDaysToIsoDate(today, -DAYS_BACK);
  const maxWorkday = addDaysToIsoDate(today, DAYS_AHEAD);

  useEffect(() => {
    if (currentUser.role !== "admin") {
      return;
    }
    let isCancelled = false;
    getCompanyDaysOff(currentBusiness.id, minWorkday, maxWorkday)
      .then((loadedCompanyDaysOff) => {
        if (!isCancelled) {
          setCompanyDaysOff(loadedCompanyDaysOff);
        }
      })
      .catch((loadError: unknown) => {
        if (!isCancelled) {
          showRequestErrorToast(loadError, "load the company days off");
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [currentUser.role, currentBusiness.id, minWorkday, maxWorkday, reloadCount]);

  if (currentUser.role !== "admin") {
    return null;
  }

  async function handleSubmitCompanyDayOff(formValues: CompanyDayOffFormValues): Promise<string | null> {
    try {
      await setCompanyDayOff(currentBusiness.id, formValues.workday, true, formValues.note);
    } catch (submitError) {
      return submitError instanceof Error ? submitError.message : "The company day off couldn't be saved. Try again.";
    }
    setReloadCount((count) => count + 1);
    return null;
  }

  async function handleClickRemoveCompanyDayOff(workday: string) {
    setRemovingWorkday(workday);
    try {
      await setCompanyDayOff(currentBusiness.id, workday, false, "");
      setReloadCount((count) => count + 1);
    } catch (removeError) {
      showRequestErrorToast(removeError, "remove the company day off", "It's still marked for everyone.");
    } finally {
      setRemovingWorkday(null);
    }
  }

  return (
    <SettingsSection
      title={`Company days off · ${currentBusiness.shortName}`}
      description="Mark a weekday that applies to everyone in this business. Nobody gets daily-update to-dos or missed-update flags that day, and repeating cards skip it."
    >
      <CompanyDayOffForm minWorkday={minWorkday} maxWorkday={maxWorkday} onSubmit={handleSubmitCompanyDayOff} />
      {companyDaysOff.length === 0 ? (
        <p className="text-sm text-muted-foreground">No company days off in this window.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {companyDaysOff.map((companyDayOff) => (
            <li key={companyDayOff.workday} className="flex items-center justify-between gap-3 text-sm">
              <span>
                {formatCompanyDayOffDate(companyDayOff.workday)}
                {companyDayOff.note && <span className="text-muted-foreground"> · {companyDayOff.note}</span>}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={removingWorkday === companyDayOff.workday}
                onClick={() => handleClickRemoveCompanyDayOff(companyDayOff.workday)}
              >
                <Trash2 aria-hidden />
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
