"use client";

import { LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { recordActivityEvent } from "@/api/access-log";
import { getSafeNextPath } from "@/lib/safe-next-path";
import { signInWithPassword, signOut } from "@/api/auth";
import { getCurrentTwoFactorStep, verifySignInCode } from "@/api/two-factor";
import TwoFactorSetup from "@/components/auth/two-factor-setup";
import { useDataMode } from "@/components/data-mode-provider";
import EmailSignInForm from "@/components/forms/email-sign-in-form";
import PasswordSignInForm from "@/components/forms/password-sign-in-form";
import TwoFactorCodeForm from "@/components/forms/two-factor-code-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { showRequestErrorToast } from "@/lib/toast";
import type { TwoFactorStep } from "@/types/two-factor";

// Email and password is the only sign-in for now. Set these to true to offer the others again.
// Google needs its provider set up in Supabase (nwt-server: docs/google-sign-in-setup.md).
const IS_GOOGLE_SIGN_IN_ENABLED = false;
// Email links need custom SMTP in Supabase: the built-in sender allows only a few emails an hour.
const IS_EMAIL_LINK_SIGN_IN_ENABLED = false;

const SIGN_IN_ERROR_MESSAGES: Record<string, string> = {
  "sign-in-failed": "That sign-in link didn't work or has expired. Try again.",
};

function getAuthCallbackUrl(nextPath: string): string {
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
}

/**
 * Email and password sign-in, then a two-factor code or its first-time setup. Google and email
 * links are available behind flags (E4-3). Mock mode needs no sign-in.
 */
export default function SignInPanel() {
  const { dataMode } = useDataMode();
  const router = useRouter();
  const searchParams = useSearchParams();
  // Where to go after signing in, e.g. a shared ticket link (decided 2026-12-03).
  const nextPath = getSafeNextPath(searchParams.get("next"));
  const supabase = getSupabaseBrowserClient();

  const [googleError, setGoogleError] = useState<string | null>(null);
  // Null while checking whether this browser is already part of the way in.
  const [twoFactorStep, setTwoFactorStep] = useState<TwoFactorStep | null>(null);
  // Only a password or code given on this visit counts as a sign-in in the access log.
  const hasSignedInOnThisVisit = useRef(false);

  useEffect(() => {
    if (dataMode !== "live" || !supabase) {
      return;
    }
    let isCancelled = false;
    getCurrentTwoFactorStep()
      .then((currentStep) => {
        if (isCancelled || hasSignedInOnThisVisit.current) {
          return;
        }
        if (currentStep === "done") {
          router.replace(nextPath);
        } else {
          setTwoFactorStep(currentStep);
        }
      })
      .catch((stepError: unknown) => {
        if (!isCancelled) {
          showRequestErrorToast(stepError, "check your sign-in");
          setTwoFactorStep("password");
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [dataMode, supabase, router, nextPath]);

  const callbackError = SIGN_IN_ERROR_MESSAGES[searchParams.get("error") ?? ""];

  async function handleClickGoogleSignIn() {
    if (!supabase) {
      return;
    }
    setGoogleError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      // TODO: Limit to the company's Google Workspace domain (hd) once it's confirmed.
      options: { redirectTo: getAuthCallbackUrl(nextPath) },
    });
    if (error) {
      setGoogleError(error.message);
    }
  }

  async function handleSubmitPasswordSignIn(
    emailOrUsername: string,
    password: string,
  ): Promise<string | null> {
    const errorMessage = await signInWithPassword(emailOrUsername, password);
    if (errorMessage) {
      return errorMessage;
    }
    hasSignedInOnThisVisit.current = true;
    try {
      const nextStep = await getCurrentTwoFactorStep();
      if (nextStep === "done") {
        await finishSignIn();
      } else {
        setTwoFactorStep(nextStep);
      }
    } catch (stepError) {
      showRequestErrorToast(stepError, "finish signing in");
      return "Your password was right, but the next step didn't load. Try again.";
    }
    return null;
  }

  async function finishSignIn() {
    // Google and email links are recorded by /auth/callback instead.
    if (hasSignedInOnThisVisit.current) {
      await recordActivityEvent("sign-in");
    }
    router.replace(nextPath);
    // Re-render server components with the new session cookie.
    router.refresh();
  }

  async function handleSubmitSignInCode(code: string) {
    const errorMessage = await verifySignInCode(code);
    if (!errorMessage) {
      hasSignedInOnThisVisit.current = true;
      await finishSignIn();
    }
    return errorMessage;
  }

  async function handleVerifyNewAuthenticator() {
    hasSignedInOnThisVisit.current = true;
    await finishSignIn();
  }

  async function handleClickCancelTwoFactor() {
    // Backing out of the code step must not sign them out on their other computers.
    await signOut("live", "local");
    hasSignedInOnThisVisit.current = false;
    setTwoFactorStep("password");
  }

  async function handleSubmitEmailSignIn(
    email: string,
  ): Promise<string | null> {
    if (!supabase) {
      return "Sign-in isn't set up.";
    }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: getAuthCallbackUrl(nextPath) },
    });
    return error?.message ?? null;
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-6 rounded-xl border bg-card p-6 shadow-sm">
      <div className="flex flex-col gap-1">
        <span className="flex items-center gap-2 font-heading text-sm font-semibold">
          <LayoutDashboard aria-hidden className="size-4 text-primary" />
          FFL Operations Portal
        </span>
        <h1 className="font-heading text-xl font-semibold">
          {twoFactorStep === "code"
            ? "Enter your code"
            : twoFactorStep === "setup"
              ? "Set up two-factor sign-in"
              : "Sign in"}
        </h1>
      </div>

      {dataMode === "mock" ? (
        <div className="flex flex-col gap-3 text-sm">
          <p className="text-muted-foreground">
            The portal is in mock mode, which uses sample data and needs no
            sign-in.
          </p>
          <Link
            href="/kanban"
            className={buttonVariants({ className: "w-fit" })}
          >
            Go to the board
          </Link>
        </div>
      ) : !supabase ? (
        <p className="text-sm text-muted-foreground">
          Live mode isn&rsquo;t set up: add the Supabase settings to{" "}
          <code>.env</code> (see <code>.env.example</code>).
        </p>
      ) : twoFactorStep === null ? (
        <p className="text-sm text-muted-foreground">Checking your sign-in…</p>
      ) : twoFactorStep === "code" ? (
        <div className="flex flex-col gap-3 text-sm">
          <p className="text-muted-foreground">
            Open your authenticator app and type the 6-digit code. Lost your phone? Ask your portal admin to reset it.
          </p>
          <TwoFactorCodeForm
            submitLabel="Verify"
            cancelLabel="Sign out"
            onSubmit={handleSubmitSignInCode}
            onCancel={() => void handleClickCancelTwoFactor()}
          />
        </div>
      ) : twoFactorStep === "setup" ? (
        <TwoFactorSetup
          cancelLabel="Sign out"
          onDone={handleVerifyNewAuthenticator}
          onCancel={() => void handleClickCancelTwoFactor()}
          onSkip={() => void finishSignIn()}
        />
      ) : (
        <>
          {callbackError && (
            <p role="alert" className="text-sm text-destructive">
              {callbackError}
            </p>
          )}
          <PasswordSignInForm onSubmit={handleSubmitPasswordSignIn} />
          {(IS_GOOGLE_SIGN_IN_ENABLED || IS_EMAIL_LINK_SIGN_IN_ENABLED) && (
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
          )}
          {IS_GOOGLE_SIGN_IN_ENABLED && (
            <div className="flex flex-col gap-1.5">
              <Button variant="outline" onClick={handleClickGoogleSignIn}>
                <svg aria-hidden viewBox="0 0 24 24" className="size-4">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1H12v2.98h5.38c-.24 1.36-1.62 3.98-5.38 3.98-3.24 0-5.88-2.68-5.88-5.98S8.76 6.1 12 6.1c1.84 0 3.08.78 3.78 1.46l2.58-2.48C16.7 3.54 14.56 2.6 12 2.6 6.8 2.6 2.6 6.8 2.6 12s4.2 9.4 9.4 9.4c5.42 0 9.02-3.8 9.02-9.16 0-.62-.06-1.08-.15-1.54z"
                  />
                </svg>
                Continue with Google
              </Button>
              {googleError && (
                <p role="alert" className="text-xs text-destructive">
                  {googleError}
                </p>
              )}
            </div>
          )}
          {IS_EMAIL_LINK_SIGN_IN_ENABLED && (
            <EmailSignInForm onSubmit={handleSubmitEmailSignIn} />
          )}
        </>
      )}
    </div>
  );
}
