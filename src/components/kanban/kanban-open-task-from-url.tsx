"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { findTicket } from "@/api/tickets";
import { useKanbanIdentity } from "@/components/kanban/kanban-identity-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { findTaskById } from "@/lib/kanban";
import { TICKET_PARAM } from "@/lib/ticket-links";
import { showErrorToast, showRequestErrorToast } from "@/lib/toast";
import type { KanbanTask } from "@/types/kanban";
import type { KanbanOpenTaskFromUrlProps, PendingTicket, TicketUnavailableReason } from "@/types/ticket-links";

const BOARD_PATH = "/kanban";
const TASK_ID_PARAM = "task";

function readUrlTicket(): string | null {
  return new URLSearchParams(window.location.search).get(TICKET_PARAM);
}

/** How many history entries back the board had no ticket open, as far as this tab knows. */
function readTicketDepth(): number {
  return (window.history.state as { ticketDepth?: number } | null)?.ticketDepth ?? 0;
}

function isSameTicket(firstLabel: string | null, secondLabel: string | null): boolean {
  return firstLabel?.toUpperCase() === secondLabel?.toUpperCase();
}

function getBoardUrl(ticketLabel: string | null): string {
  const searchParams = new URLSearchParams(window.location.search);
  searchParams.delete(TASK_ID_PARAM);
  if (ticketLabel) {
    searchParams.set(TICKET_PARAM, ticketLabel);
  } else {
    searchParams.delete(TICKET_PARAM);
  }
  const query = searchParams.toString();
  return query ? `${window.location.pathname}?${query}` : window.location.pathname;
}

/**
 * Keeps the open card and ?ticket= in step: opening a card adds it to the address, closing it takes it
 * off, and Back, refresh or a pasted link open what the address names. Also opens the card in ?task=
 * (from a notification link). Rendered inside <Suspense> so the rest of the board can prerender.
 */
export default function KanbanOpenTaskFromUrl({
  tasksByStatus,
  isBoardReady,
  openTicketLabel,
  onOpenTask,
  onCloseTask,
  onTicketUnavailable,
}: KanbanOpenTaskFromUrlProps) {
  const { currentBusiness, availableBusinesses, selectBusiness } = useKanbanIdentity();
  const { dataMode } = useDataMode();
  const searchParams = useSearchParams();
  const ticketParam = searchParams.get(TICKET_PARAM);
  const taskIdParam = searchParams.get(TASK_ID_PARAM);

  // Bumped when something outside React (history, the ticket lookup) needs another pass.
  const [syncPassNumber, setSyncPassNumber] = useState(0);
  // What the address and the board showed at the last pass, to tell which of the two changed.
  const lastSyncedRef = useRef<{ urlTicket: string | null; openTicket: string | null }>({
    urlTicket: null,
    openTicket: null,
  });
  const pendingTicketRef = useRef<PendingTicket | null>(null);
  // True between asking the browser to go back and it getting there.
  const isGoingBackRef = useRef(false);

  function requestSyncPass() {
    setSyncPassNumber((passNumber) => passNumber + 1);
  }

  function findTaskByTicket(ticketLabel: string): KanbanTask | undefined {
    return Object.values(tasksByStatus)
      .flat()
      .find((task) => isSameTicket(task.ticketLabel, ticketLabel));
  }

  function removeTicketFromUrl() {
    window.history.replaceState(null, "", getBoardUrl(null));
    lastSyncedRef.current.urlTicket = null;
  }

  function giveUpOnPendingTicket(ticketLabel: string, reason: TicketUnavailableReason) {
    pendingTicketRef.current = null;
    removeTicketFromUrl();
    onTicketUnavailable(ticketLabel, reason);
  }

  function lookUpPendingTicket(pendingTicket: PendingTicket) {
    pendingTicket.isLookingUp = true;
    findTicket(pendingTicket.label.toUpperCase(), dataMode)
      .then((lookup) => {
        pendingTicket.lookup = lookup;
        requestSyncPass();
      })
      .catch((lookupError: unknown) => {
        if (pendingTicketRef.current === pendingTicket) {
          pendingTicketRef.current = null;
          showRequestErrorToast(lookupError, `open ${pendingTicket.label}`, "Reload the page to try again.");
        }
      });
  }

  function resolvePendingTicket() {
    const pendingTicket = pendingTicketRef.current;
    if (!pendingTicket) {
      return;
    }
    // The person has moved on to something else.
    if (!isSameTicket(pendingTicket.label, readUrlTicket())) {
      pendingTicketRef.current = null;
      return;
    }
    if (!isBoardReady) {
      return;
    }

    const task = findTaskByTicket(pendingTicket.label);
    if (task) {
      pendingTicketRef.current = null;
      onOpenTask(task);
      return;
    }
    if (!pendingTicket.isLookingUp) {
      lookUpPendingTicket(pendingTicket);
      return;
    }

    const { lookup, switchedToBusinessId, label } = pendingTicket;
    if (!lookup) {
      return;
    }
    if (switchedToBusinessId) {
      // Its business has loaded and the card still isn't there.
      if (switchedToBusinessId === currentBusiness.id) {
        giveUpOnPendingTicket(label, "unavailable");
      }
      return;
    }
    if (lookup.status === "signed-out") {
      pendingTicketRef.current = null;
      showErrorToast(`${label} couldn't be opened`, {
        description: "Your sign-in has expired. Sign out and sign in again.",
      });
      return;
    }
    if (lookup.status === "no-access") {
      giveUpOnPendingTicket(label, "no-access");
      return;
    }
    if (lookup.status === "not-found") {
      giveUpOnPendingTicket(label, lookup.isAccessUnknown ? "unavailable" : "missing");
      return;
    }
    // Sample data can find a ticket of a business the person isn't in; the database never does.
    if (!availableBusinesses.some((business) => business.id === lookup.businessId)) {
      giveUpOnPendingTicket(label, "no-access");
      return;
    }
    if (lookup.businessId !== currentBusiness.id) {
      pendingTicket.switchedToBusinessId = lookup.businessId;
      selectBusiness(lookup.businessId);
      return;
    }
    // It exists but isn't on the loaded board, such as an archived card.
    giveUpOnPendingTicket(label, "unavailable");
  }

  /** The address changed without the board doing it: Back, Forward, a link or a page load. */
  function followUrl(urlTicket: string | null) {
    pendingTicketRef.current = null;
    if (!urlTicket) {
      if (openTicketLabel) {
        onCloseTask();
      }
      return;
    }
    if (isSameTicket(urlTicket, openTicketLabel)) {
      return;
    }
    const task = findTaskByTicket(urlTicket);
    if (task && isBoardReady) {
      onOpenTask(task);
      return;
    }
    if (openTicketLabel) {
      onCloseTask();
    }
    pendingTicketRef.current = { label: urlTicket, isLookingUp: false, lookup: null, switchedToBusinessId: null };
  }

  /** The board opened, changed or closed a card, so the address follows. */
  function followBoard(previousTicketLabel: string | null) {
    const urlTicket = readUrlTicket();
    if (openTicketLabel) {
      if (!isSameTicket(openTicketLabel, urlTicket)) {
        window.history.pushState({ ticketDepth: readTicketDepth() + 1 }, "", getBoardUrl(openTicketLabel));
        lastSyncedRef.current.urlTicket = openTicketLabel;
      }
      return;
    }
    // Leaves the address alone when it already names something other than the card that closed.
    if (!urlTicket || !isSameTicket(previousTicketLabel, urlTicket)) {
      return;
    }
    const ticketDepth = readTicketDepth();
    if (ticketDepth > 0) {
      // Going back, rather than rewriting, so Back afterwards doesn't land on a closed card.
      isGoingBackRef.current = true;
      window.history.go(-ticketDepth);
    } else {
      removeTicketFromUrl();
    }
  }

  const syncBoardWithUrl = useEffectEvent(() => {
    if (window.location.pathname !== BOARD_PATH || isGoingBackRef.current) {
      return;
    }

    if (taskIdParam) {
      const taskToOpen = findTaskById(tasksByStatus, taskIdParam);
      if (taskToOpen) {
        window.history.replaceState(null, "", getBoardUrl(taskToOpen.ticketLabel || null));
        lastSyncedRef.current = { urlTicket: readUrlTicket(), openTicket: openTicketLabel };
        pendingTicketRef.current = null;
        onOpenTask(taskToOpen);
        return;
      }
    }

    const urlTicket = readUrlTicket();
    const previousSync = lastSyncedRef.current;
    lastSyncedRef.current = { urlTicket, openTicket: openTicketLabel };
    if (urlTicket !== previousSync.urlTicket) {
      followUrl(urlTicket);
    } else if (openTicketLabel !== previousSync.openTicket) {
      followBoard(previousSync.openTicket);
    }
    resolvePendingTicket();
  });

  const handleArrivalFromGoingBack = useEffectEvent(() => {
    if (!isGoingBackRef.current) {
      return;
    }
    isGoingBackRef.current = false;
    // A ticket that was opened by a link has one underneath; take it off too.
    if (readUrlTicket()) {
      removeTicketFromUrl();
    }
    lastSyncedRef.current.urlTicket = null;
    requestSyncPass();
  });

  /**
   * Next.js keeps a page it has left, hidden, with its state. The card and any dialog are closed on the
   * way out, so coming back shows what the address then says.
   */
  const resetWhenBoardIsHidden = useEffectEvent(() => {
    onCloseTask();
    lastSyncedRef.current = { urlTicket: null, openTicket: null };
    pendingTicketRef.current = null;
    isGoingBackRef.current = false;
  });

  useLayoutEffect(() => () => resetWhenBoardIsHidden(), []);

  useEffect(() => {
    function handlePopState() {
      // After Next's own handler, so it doesn't overwrite the address written here.
      window.setTimeout(() => handleArrivalFromGoingBack(), 0);
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    syncBoardWithUrl();
  }, [ticketParam, taskIdParam, openTicketLabel, tasksByStatus, isBoardReady, currentBusiness.id, syncPassNumber]);

  return null;
}
