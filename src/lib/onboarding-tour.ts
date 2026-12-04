import type { DriveStep } from "driver.js";
import { ONBOARDING_TOUR_DISMISSED_VALUE, PAGE_TOURS } from "@/constants/onboarding-tour";
import type { TourPage } from "@/types/onboarding-tour";
import type { PortalRole } from "@/types/roles";

export function getTourPageForPath(pathname: string): TourPage | null {
  return (Object.keys(PAGE_TOURS) as TourPage[]).find((page) => PAGE_TOURS[page].path === pathname) ?? null;
}

/** The first match that is on screen. A page kept hidden after navigating away doesn't count. */
export function findVisibleElement(selector: string): Element | null {
  return Array.from(document.querySelectorAll(selector)).find((element) => element.getClientRects().length > 0) ?? null;
}

export function isOnboardingTourDismissed(page: TourPage): boolean {
  try {
    return window.localStorage.getItem(PAGE_TOURS[page].storageKey) === ONBOARDING_TOUR_DISMISSED_VALUE;
  } catch {
    // Storage blocked: treat as not dismissed; the tour still only auto-starts once per visit.
    return false;
  }
}

export function dismissOnboardingTour(page: TourPage): void {
  try {
    window.localStorage.setItem(PAGE_TOURS[page].storageKey, ONBOARDING_TOUR_DISMISSED_VALUE);
  } catch {
    // Not saved; the tour may show again on a later visit.
  }
}

/** A page's tour for a role, skipping steps whose element isn't on screen. */
export function buildOnboardingTourSteps(page: TourPage, role: PortalRole): DriveStep[] {
  return PAGE_TOURS[page].steps
    .filter((tourStep) => !tourStep.roles || tourStep.roles.includes(role))
    .flatMap((tourStep) => {
      const element = tourStep.target ? findVisibleElement(`[data-tour="${tourStep.target}"]`) : undefined;
      if (element === null) {
        return [];
      }
      const popover = { title: tourStep.title, description: tourStep.description, side: tourStep.side, align: "start" as const };
      return [{ element, popover }];
    });
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
