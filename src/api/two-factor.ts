import { callPortalApi } from "@/lib/portal-api";
import { getTwoFactorStep } from "@/lib/two-factor";
import { describeRequestError } from "@/lib/request-error";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { showRequestErrorToast } from "@/lib/toast";
import type { TotpEnrollment, TwoFactorStep } from "@/types/two-factor";

const WRONG_CODE_MESSAGE =
  "That code didn't work. Enter the newest code from your app, and check your phone's clock is set automatically.";

function getSupabase() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("Live mode isn't set up.");
  }
  return supabase;
}

/** Where the current session stands. Asks Supabase for the person, so a new enrollment is seen. */
export async function getCurrentTwoFactorStep(): Promise<TwoFactorStep> {
  const supabase = getSupabase();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  // No session is a normal answer; anything else (network, server) must be shown.
  if (userError && userError.name !== "AuthSessionMissingError") {
    throw userError;
  }
  if (!userData.user) {
    return "password";
  }
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) {
    throw error;
  }
  return getTwoFactorStep(data.currentLevel, userData.user.factors, true);
}

export async function hasTwoFactorSetUp(): Promise<boolean> {
  const { data, error } = await getSupabase().auth.mfa.listFactors();
  if (error) {
    throw error;
  }
  return data.totp.length > 0;
}

export async function startTotpEnrollment(): Promise<TotpEnrollment> {
  const supabase = getSupabase();
  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) {
    throw listError;
  }
  // A setup left halfway keeps an unused factor, which would block starting again.
  for (const factor of factors.all.filter((candidate) => candidate.status === "unverified")) {
    const { error } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
    if (error) {
      throw error;
    }
  }
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp" });
  if (error) {
    throw error;
  }
  return { factorId: data.id, qrCodeUrl: data.totp.qr_code, secret: data.totp.secret };
}

/** Resolves to an error message, or null once the session has passed two-factor sign-in. */
export async function verifyTotpCode(factorId: string, code: string): Promise<string | null> {
  const { error } = await getSupabase().auth.mfa.challengeAndVerify({ factorId, code });
  if (!error) {
    return null;
  }
  if (error.code === "mfa_verification_failed") {
    return WRONG_CODE_MESSAGE;
  }
  showRequestErrorToast(error, "check your code");
  return describeRequestError(error, "check your code").description;
}

/** verifyTotpCode against the authenticator this person has already set up. */
export async function verifySignInCode(code: string): Promise<string | null> {
  const { data, error } = await getSupabase().auth.mfa.listFactors();
  if (error || data.totp.length === 0) {
    const cause = error ?? new Error("No authenticator is set up for this account.");
    showRequestErrorToast(cause, "check your code");
    return "Your authenticator couldn't be found. Refresh the page and try again.";
  }
  return verifyTotpCode(data.totp[0].id, code);
}

/** Live mode. Ids of the people in a business who have set up two-factor sign-in. */
export async function getTwoFactorEnrolledUserIds(businessId: string): Promise<string[]> {
  const { enrolledUserIds } = await callPortalApi<{ enrolledUserIds: string[] }>(
    `/two-factor/status?businessId=${encodeURIComponent(businessId)}`,
  );
  return enrolledUserIds;
}

/** Live mode, admins only. Resolves to how many authenticators were removed. */
export async function resetTeamMemberTwoFactor(userId: string): Promise<number> {
  const { removedCount } = await callPortalApi<{ removedCount: number }>("/two-factor/reset", {
    method: "POST",
    body: { userId },
  });
  return removedCount;
}
