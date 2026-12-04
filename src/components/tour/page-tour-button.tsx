"use client";

import { CircleHelp } from "lucide-react";
import HintTooltip from "@/components/hint-tooltip";
import { useOnboardingTour } from "@/components/onboarding-tour-provider";
import { Button } from "@/components/ui/button";
import type { PageTourProps } from "@/types/onboarding-tour";

/** The ? beside a page title: replays that page's tour. */
export default function PageTourButton({ page }: PageTourProps) {
  const { requestTour } = useOnboardingTour();

  return (
    <HintTooltip label="Take the tour of this page" side="right">
      <Button variant="ghost" size="icon-sm" aria-label="Take the tour of this page" onClick={() => requestTour(page)}>
        <CircleHelp aria-hidden />
      </Button>
    </HintTooltip>
  );
}
