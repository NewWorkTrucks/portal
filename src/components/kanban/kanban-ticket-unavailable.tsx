"use client";

import { X } from "lucide-react";
import { useEffect, useEffectEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TICKET_UNAVAILABLE_MESSAGES } from "@/constants/ticket-unavailable";
import { parseTicketLabel } from "@/lib/ticket-label";
import type { KanbanTicketUnavailableProps } from "@/types/ticket-links";

/** Says over the board why a ticket link couldn't be opened. It closes with X, Close, Esc or Back. */
export default function KanbanTicketUnavailable({ ticket, isOpen, onOpenChange }: KanbanTicketUnavailableProps) {
  const closeOnHistoryMove = useEffectEvent(() => onOpenChange(false));

  // The ticket is already off the address, so Back wouldn't otherwise be noticed.
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    function handlePopState() {
      closeOnHistoryMove();
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [isOpen]);

  const message = TICKET_UNAVAILABLE_MESSAGES[ticket?.reason ?? "unavailable"];
  // The address can hold any text; only a real ticket number is repeated back.
  const ticketLabel = ticket ? parseTicketLabel(ticket.label) : null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange} disablePointerDismissal>
      <DialogContent overlayClassName="bg-black/65">
        <DialogHeader className="pr-8">
          {ticketLabel && <p className="text-muted-foreground">{ticketLabel}</p>}
          <DialogTitle>{message.title}</DialogTitle>
          <DialogDescription>{message.description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            <X aria-hidden />
            Close
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
