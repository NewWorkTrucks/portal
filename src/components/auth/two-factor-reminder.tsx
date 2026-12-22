"use client";

import { BellOff, Clock, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { isTwoFactorReminderDue, saveTwoFactorReminderChoice } from "@/api/two-factor";
import TwoFactorSetup from "@/components/auth/two-factor-setup";
import { useDataMode } from "@/components/data-mode-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { showRequestErrorToast, showSuccessToast } from "@/lib/toast";
import type { TwoFactorReminderChoice } from "@/types/two-factor";

// The person's own calendar day, as YYYY-MM-DD.
function getLocalDay(daysFromToday: number): string {
  const day = new Date();
  day.setDate(day.getDate() + daysFromToday);
  return day.toLocaleDateString("en-CA");
}

/** Asks people without two-factor sign-in to set it up (live mode). */
export default function TwoFactorReminder() {
  const { dataMode } = useDataMode();

  const [isOpen, setIsOpen] = useState(false);
  const [isSettingUp, setIsSettingUp] = useState(false);

  useEffect(() => {
    if (dataMode !== "live") {
      return;
    }
    let isCancelled = false;
    isTwoFactorReminderDue(getLocalDay(0))
      .then((isDue) => {
        if (!isCancelled) {
          setIsOpen(isDue);
        }
      })
      .catch((loadError: unknown) => showRequestErrorToast(loadError, "check your two-factor sign-in"));
    return () => {
      isCancelled = true;
    };
  }, [dataMode]);

  function handleChooseLater(choice: TwoFactorReminderChoice) {
    setIsOpen(false);
    saveTwoFactorReminderChoice(choice).catch((saveError: unknown) =>
      showRequestErrorToast(saveError, "save your choice", "You'll be asked again."),
    );
  }

  function handleChangeOpen(nextIsOpen: boolean) {
    // Closing with Escape or the X only hides it until the portal is next loaded.
    setIsOpen(nextIsOpen);
    if (!nextIsOpen) {
      setIsSettingUp(false);
    }
  }

  function handleFinishSetup() {
    handleChangeOpen(false);
    showSuccessToast("Two-factor sign-in is on");
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleChangeOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isSettingUp ? "Set up two-factor sign-in" : "Protect your account"}</DialogTitle>
          <DialogDescription>
            Add a code from your phone to your sign-in. It takes about a minute. Other computers you&rsquo;re signed in
            on will be signed out.
          </DialogDescription>
        </DialogHeader>
        {isSettingUp ? (
          <TwoFactorSetup cancelLabel="Cancel" onDone={handleFinishSetup} onCancel={() => setIsSettingUp(false)} />
        ) : (
          <div className="flex flex-col gap-2">
            <Button onClick={() => setIsSettingUp(true)}>
              <ShieldCheck aria-hidden />
              Set up now
            </Button>
            <Button variant="outline" onClick={() => handleChooseLater({ remindOn: getLocalDay(1) })}>
              <Clock aria-hidden />
              Remind me later
            </Button>
            <Button variant="ghost" onClick={() => handleChooseLater({ isHidden: true })}>
              <BellOff aria-hidden />
              Don&rsquo;t show again
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
