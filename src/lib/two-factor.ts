import type { TwoFactorStep } from "@/types/two-factor";

/**
 * The next sign-in step. `factors` must come from auth.getUser() rather than the stored session, so
 * a device that signed in before the person set up 2FA still notices.
 */
export function getTwoFactorStep(
  assuranceLevel: string | null | undefined,
  factors: { status: string }[] | undefined,
  isSignedIn: boolean,
): TwoFactorStep {
  if (!isSignedIn) {
    return "password";
  }
  if (assuranceLevel === "aal2") {
    return "done";
  }
  return factors?.some((factor) => factor.status === "verified") ? "code" : "setup";
}
