"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, type ReactNode, useContext, useState } from "react";
import { PAGE_TOURS } from "@/constants/onboarding-tour";
import { getTourPageForPath } from "@/lib/onboarding-tour";
import type { OnboardingTourContextValue, TourPage } from "@/types/onboarding-tour";

const OnboardingTourContext = createContext<OnboardingTourContextValue | null>(null);

type OnboardingTourProviderProps = {
  children: ReactNode;
};

/**
 * Lets any page ask for a tour (E5-2). Each tour runs on its own page, which reads the
 * request; this provider just carries it across navigation.
 */
export function OnboardingTourProvider({ children }: OnboardingTourProviderProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [pendingTourPage, setPendingTourPage] = useState<TourPage | null>(null);
  const [startedTourPages, setStartedTourPages] = useState<readonly TourPage[]>([]);

  function requestTour(page?: TourPage) {
    const requestedPage = page ?? getTourPageForPath(pathname) ?? "kanban";
    setPendingTourPage(requestedPage);
    if (pathname !== PAGE_TOURS[requestedPage].path) {
      router.push(PAGE_TOURS[requestedPage].path);
    }
  }

  function markTourStarted(page: TourPage) {
    setPendingTourPage(null);
    setStartedTourPages((pages) => (pages.includes(page) ? pages : [...pages, page]));
  }

  return (
    <OnboardingTourContext.Provider value={{ requestTour, pendingTourPage, markTourStarted, startedTourPages }}>
      {children}
    </OnboardingTourContext.Provider>
  );
}

export function useOnboardingTour(): OnboardingTourContextValue {
  const onboardingTourContext = useContext(OnboardingTourContext);

  if (!onboardingTourContext) {
    throw new Error("useOnboardingTour must be used inside <OnboardingTourProvider>.");
  }

  return onboardingTourContext;
}
