"use client";

import { createContext, type ReactNode, useContext } from "react";
import { useProposalsState } from "@/hooks/use-proposals-state";
import type { ProposalsState } from "@/types/proposal";

const ProposalsContext = createContext<ProposalsState | null>(null);

/**
 * The current business's proposals (US-3.9), loaded once for the whole portal so the Proposals page
 * and the count beside its link always agree.
 */
export function ProposalsProvider({ children }: { children: ReactNode }) {
  const proposalsState = useProposalsState();

  return <ProposalsContext.Provider value={proposalsState}>{children}</ProposalsContext.Provider>;
}

export function useProposals(): ProposalsState {
  const proposalsState = useContext(ProposalsContext);
  if (!proposalsState) {
    throw new Error("useProposals must be used inside ProposalsProvider.");
  }
  return proposalsState;
}
