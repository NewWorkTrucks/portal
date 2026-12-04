"use client";

import { type Driver, driver } from "driver.js";
import "driver.js/dist/driver.css";
import { useEffect, useRef } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import { useOnboardingTour } from "@/components/onboarding-tour-provider";
import {
  buildOnboardingTourSteps,
  dismissOnboardingTour,
  findVisibleElement,
  isOnboardingTourDismissed,
  prefersReducedMotion,
} from "@/lib/onboarding-tour";
import type { PageTourProps } from "@/types/onboarding-tour";

// Lets the page lay out before the tour measures the elements it highlights.
const TOUR_START_DELAY_MS = 400;
// The tour waits for anything marked data-tour-loading, but not forever.
const MAX_LOADING_CHECKS = 20;

/**
 * Walks a person through one page with driver.js (E5-2 began it on the board). It starts on their
 * first visit until they finish it or choose "Don't show again"; the ? button and Settings replay it.
 */
export default function PageTour({ page }: PageTourProps) {
  const { currentUser } = useCurrentUser();
  const { pendingTourPage, startedTourPages, markTourStarted } = useOnboardingTour();
  const isRequested = pendingTourPage === page;
  const hasStartedThisVisit = startedTourPages.includes(page);

  const tourDriverRef = useRef<Driver | null>(null);

  function startTour() {
    tourDriverRef.current?.destroy();
    const scrollListening = new AbortController();

    const tourDriver = driver({
      steps: buildOnboardingTourSteps(page, currentUser.role),
      showProgress: true,
      progressText: "{{current}} of {{total}}",
      nextBtnText: "Next",
      prevBtnText: "Back",
      doneBtnText: "Done",
      popoverClass: "ffl-tour-popover",
      animate: !prefersReducedMotion(),
      smoothScroll: !prefersReducedMotion(),
      stagePadding: 6,
      stageRadius: 10,
      skipMissingElement: true,
      onPopoverRender: (popover) => {
        const dismissButton = document.createElement("button");
        dismissButton.type = "button";
        dismissButton.className = "ffl-tour-dismiss-button";
        dismissButton.textContent = "Don't show again";
        dismissButton.addEventListener("click", () => {
          dismissOnboardingTour(page);
          tourDriver.destroy();
        });
        popover.footer.prepend(dismissButton);
      },
      onDestroyed: (_element, _step, { reason }) => {
        scrollListening.abort();
        // Finishing counts as "seen"; closing early shows it again on the next visit.
        if (reason === "done") {
          dismissOnboardingTour(page);
        }
        tourDriverRef.current = null;
      },
    });

    tourDriverRef.current = tourDriver;
    markTourStarted(page);
    tourDriver.drive();
    // driver.js only follows the window's scrolling, but the portal scrolls inside its own areas.
    // Scroll events don't bubble, so catch them on the way down.
    document.addEventListener("scroll", () => tourDriver.refresh(), {
      capture: true,
      passive: true,
      signal: scrollListening.signal,
    });
  }

  useEffect(() => {
    const shouldStartTour = isRequested || (!hasStartedThisVisit && !isOnboardingTourDismissed(page));

    if (!shouldStartTour || tourDriverRef.current?.isActive()) {
      return;
    }

    let loadingChecks = 0;
    let startTimeout = window.setTimeout(startWhenLoaded, TOUR_START_DELAY_MS);
    function startWhenLoaded() {
      if (findVisibleElement("[data-tour-loading]") && loadingChecks < MAX_LOADING_CHECKS) {
        loadingChecks += 1;
        startTimeout = window.setTimeout(startWhenLoaded, TOUR_START_DELAY_MS);
        return;
      }
      startTour();
    }
    return () => window.clearTimeout(startTimeout);
    // startTour reads the latest role when it runs; re-run only when a start is requested.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRequested, hasStartedThisVisit]);

  useEffect(() => {
    return () => tourDriverRef.current?.destroy();
  }, []);

  return null;
}
