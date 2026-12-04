import type { PortalRole } from "@/types/roles";

/** A page that has its own tour. */
export type TourPage = "kanban" | "dashboard" | "proposals" | "meetings";

/** One step of a page's tour. */
export type OnboardingTourStep = {
  id: string;
  /** The `data-tour` value of the element to highlight; omit for a centered step. */
  target?: string;
  title: string;
  description: string;
  side?: "top" | "right" | "bottom" | "left";
  /** Only shown to these roles; omit to show to everyone. */
  roles?: PortalRole[];
};

export type PageTourDefinition = {
  path: string;
  /** Where this browser remembers the tour was finished. Bump the version to show it to everyone again. */
  storageKey: string;
  steps: OnboardingTourStep[];
};

export type PageTourProps = {
  page: TourPage;
};

export type OnboardingTourContextValue = {
  /** Starts a page's tour, going to that page first if needed. Without a page: the one you're on, else Kanban. */
  requestTour: (page?: TourPage) => void;
  /** The page whose tour was requested and hasn't started yet. */
  pendingTourPage: TourPage | null;
  /** Called by a page once it starts its tour, so it doesn't start again. */
  markTourStarted: (page: TourPage) => void;
  /** Pages whose tour already started during this visit. */
  startedTourPages: readonly TourPage[];
};
