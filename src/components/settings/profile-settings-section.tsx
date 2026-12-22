"use client";

import { KeyRound, Mail, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { hasTwoFactorSetUp, watchTwoFactorVerified } from "@/api/two-factor";
import ChangePasswordDialog from "@/components/auth/change-password-dialog";
import TwoFactorSetupDialog from "@/components/auth/two-factor-setup-dialog";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import ProfileForm from "@/components/forms/profile-form";
import UsernameForm from "@/components/forms/username-form";
import ProfilePhotoField from "@/components/settings/profile-photo-field";
import SettingsSection from "@/components/settings/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { showRequestErrorToast, showSuccessToast } from "@/lib/toast";

export default function ProfileSettingsSection() {
  const { signedInUser, updateSignedInUserProfile, updateSignedInUsername } = useCurrentUser();
  const { dataMode } = useDataMode();

  const [isChangePasswordDialogOpen, setIsChangePasswordDialogOpen] = useState(false);
  const [isTwoFactorDialogOpen, setIsTwoFactorDialogOpen] = useState(false);
  // Null until known.
  const [isTwoFactorSetUp, setIsTwoFactorSetUp] = useState<boolean | null>(null);

  useEffect(() => {
    if (dataMode !== "live") {
      return;
    }
    hasTwoFactorSetUp()
      .then(setIsTwoFactorSetUp)
      .catch((loadError: unknown) => showRequestErrorToast(loadError, "check your two-factor sign-in"));
    return watchTwoFactorVerified(() => setIsTwoFactorSetUp(true));
  }, [dataMode]);

  function handleFinishTwoFactorSetup() {
    setIsTwoFactorDialogOpen(false);
    setIsTwoFactorSetUp(true);
    showSuccessToast("Two-factor sign-in is on");
  }

  return (
    <SettingsSection title="Profile" description="How teammates see you on cards, mentions and the audit log.">
      <ProfilePhotoField />
      <ProfileForm
        // Remount when the person changes (mock "view as" or a new sign-in) so the fields reset.
        key={signedInUser.id}
        initialValues={{ fullName: signedInUser.name, jobTitle: signedInUser.jobTitle }}
        onSubmit={updateSignedInUserProfile}
      />
      <UsernameForm
        // Remount when the person changes so the field resets.
        key={`${signedInUser.id}-username`}
        initialUsername={signedInUser.username ?? ""}
        onSubmit={updateSignedInUsername}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm">
        <span className="flex items-center gap-2 text-muted-foreground">
          <Mail aria-hidden className="size-4" />
          {signedInUser.email ?? "No email in mock mode"}
          {signedInUser.email && <span className="text-xs">(ask an admin to change it)</span>}
        </span>
        {dataMode === "live" && (
          <Button variant="outline" onClick={() => setIsChangePasswordDialogOpen(true)}>
            <KeyRound aria-hidden />
            Change password
          </Button>
        )}
      </div>
      {dataMode === "live" && isTwoFactorSetUp !== null && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm">
          <span className="flex items-center gap-2 text-muted-foreground">
            <ShieldCheck aria-hidden className="size-4" />
            Two-factor sign-in
            <Badge variant="secondary">{isTwoFactorSetUp ? "Set up" : "Not set up"}</Badge>
          </span>
          {!isTwoFactorSetUp && (
            <Button variant="outline" onClick={() => setIsTwoFactorDialogOpen(true)}>
              <ShieldCheck aria-hidden />
              Set up 2FA
            </Button>
          )}
        </div>
      )}
      <TwoFactorSetupDialog
        isOpen={isTwoFactorDialogOpen}
        onOpenChange={setIsTwoFactorDialogOpen}
        onDone={handleFinishTwoFactorSetup}
      />
      <ChangePasswordDialog isOpen={isChangePasswordDialogOpen} onOpenChange={setIsChangePasswordDialogOpen} />
    </SettingsSection>
  );
}
