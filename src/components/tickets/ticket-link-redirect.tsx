"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { findTicket } from "@/api/tickets";
import type { TicketLookup } from "@/types/ticket-lookup";
import { useDataMode } from "@/components/data-mode-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { DEFAULT_BUSINESS_STORAGE_KEY } from "@/constants/device-preferences";
import { TICKET_UNAVAILABLE_MESSAGES } from "@/constants/ticket-unavailable";
import { writeStoredValue } from "@/lib/browser-storage";
import { describeRequestError } from "@/lib/request-error";
import { cn } from "@/lib/utils";
import type { TicketUnavailableReason } from "@/types/ticket-links";

type TicketLinkRedirectProps = {
  /** The label from the address, or null when the address isn't a ticket. */
  ticketLabel: string | null;
};

/** Opens a shared ticket: signed-in people with access go to the card; everyone else sees why not. */
export default function TicketLinkRedirect({ ticketLabel }: TicketLinkRedirectProps) {
  const { dataMode } = useDataMode();

  const [lookup, setLookup] = useState<TicketLookup | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!ticketLabel) {
      return;
    }
    let isCancelled = false;
    findTicket(ticketLabel, dataMode)
      .then((foundTicket) => {
        if (isCancelled) {
          return;
        }
        if (foundTicket.status === "found") {
          // The card's business is the device's default, so the board loads it on arrival.
          writeStoredValue(DEFAULT_BUSINESS_STORAGE_KEY, foundTicket.businessId);
          window.location.replace(`/kanban?task=${encodeURIComponent(foundTicket.taskId)}`);
          return;
        }
        setLookup(foundTicket);
      })
      .catch((lookupError: unknown) => {
        if (!isCancelled) {
          setErrorMessage(describeRequestError(lookupError, "open this ticket").description);
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [ticketLabel, dataMode]);

  let unavailableReason: TicketUnavailableReason | null = null;
  if (!ticketLabel || (lookup?.status === "not-found" && lookup.isAccessUnknown)) {
    unavailableReason = "unavailable";
  } else if (lookup?.status === "not-found") {
    unavailableReason = "missing";
  } else if (lookup?.status === "no-access") {
    unavailableReason = "no-access";
  }

  if (unavailableReason) {
    const message = TICKET_UNAVAILABLE_MESSAGES[unavailableReason];
    return (
      <div className="flex flex-col gap-2">
        {ticketLabel && unavailableReason !== "unavailable" && (
          <p className="text-sm text-muted-foreground">{ticketLabel}</p>
        )}
        <p className="font-medium">{message.title}</p>
        <p className="text-sm text-muted-foreground">{message.description}</p>
      </div>
    );
  }

  if (lookup?.status === "signed-out") {
    return (
      <div className="flex flex-col gap-3">
        <p className="font-heading text-lg font-semibold">{ticketLabel}</p>
        <p className="text-sm text-muted-foreground">Sign in to view this ticket.</p>
        <Link
          href={`/login?next=${encodeURIComponent(`/t/${ticketLabel}`)}`}
          className={cn(buttonVariants({ className: "w-fit" }))}
        >
          Sign in
        </Link>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-destructive" role="alert">
          {errorMessage}
        </p>
        <Button variant="outline" className="w-fit" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <p role="status" className="text-sm text-muted-foreground">
      Opening {ticketLabel}…
    </p>
  );
}
