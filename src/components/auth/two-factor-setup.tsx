"use client";

import { Clock, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { startTotpEnrollment, verifyTotpCode } from "@/api/two-factor";
import TwoFactorCodeForm from "@/components/forms/two-factor-code-form";
import { Button } from "@/components/ui/button";
import { describeRequestError } from "@/lib/request-error";
import type { RequestErrorDescription } from "@/types/request-error";
import type { TotpEnrollment } from "@/types/two-factor";

type TwoFactorSetupProps = {
  cancelLabel: "Sign out" | "Cancel";
  onDone: () => void | Promise<void>;
  onCancel: () => void;
  /** Offers "Set up later" when given. */
  onSkip?: () => void;
};

/** First-time setup: scan the QR code, then prove it with a code. */
export default function TwoFactorSetup({ cancelLabel, onDone, onCancel, onSkip }: TwoFactorSetupProps) {
  const [enrollment, setEnrollment] = useState<TotpEnrollment | null>(null);
  const [loadError, setLoadError] = useState<RequestErrorDescription | null>(null);
  const [attempt, setAttempt] = useState(0);
  // One enrollment per opening: React runs effects twice in development, and a second start would
  // remove the factor the first one had just made.
  const enrollmentRequest = useRef<Promise<TotpEnrollment> | null>(null);

  useEffect(() => {
    let isCancelled = false;
    enrollmentRequest.current ??= startTotpEnrollment();
    enrollmentRequest.current
      .then((startedEnrollment) => {
        if (!isCancelled) {
          setEnrollment(startedEnrollment);
        }
      })
      .catch((enrollmentError: unknown) => {
        if (!isCancelled) {
          setLoadError(describeRequestError(enrollmentError, "start two-factor setup"));
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [attempt]);

  function handleClickTryAgain() {
    enrollmentRequest.current = null;
    setLoadError(null);
    setAttempt((previousAttempt) => previousAttempt + 1);
  }

  async function handleSubmitCode(code: string) {
    if (!enrollment) {
      return null;
    }
    const errorMessage = await verifyTotpCode(enrollment.factorId, code);
    if (!errorMessage) {
      await onDone();
    }
    return errorMessage;
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      {loadError ? (
        <div role="alert" className="flex flex-col gap-2">
          <p className="font-medium">{loadError.title}</p>
          <p className="text-muted-foreground">{loadError.description}</p>
          <details className="text-xs text-muted-foreground">
            <summary>Technical details</summary>
            {loadError.technicalDetails}
          </details>
          <Button variant="outline" onClick={handleClickTryAgain}>
            <RotateCcw aria-hidden />
            Try again
          </Button>
          <Button variant="ghost" onClick={onCancel}>
            {cancelLabel}
          </Button>
        </div>
      ) : !enrollment ? (
        <p className="text-muted-foreground">Preparing your QR code…</p>
      ) : (
        <>
          <p className="text-muted-foreground">Scan this with an authenticator app, such as Google Authenticator.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- a data address from Supabase; nothing to optimize */}
          <img
            src={enrollment.qrCodeUrl}
            alt="QR code for your authenticator app"
            className="size-40 self-center rounded-md bg-white p-2"
          />
          <p className="text-center text-muted-foreground">
            Can&rsquo;t scan it? Type this key: <span className="font-mono break-all select-all">{enrollment.secret}</span>
          </p>
          <TwoFactorCodeForm submitLabel="Turn on" cancelLabel={cancelLabel} onSubmit={handleSubmitCode} onCancel={onCancel} />
        </>
      )}
      {onSkip && (
        <Button variant="link" onClick={onSkip}>
          <Clock aria-hidden />
          Set up later
        </Button>
      )}
    </div>
  );
}
