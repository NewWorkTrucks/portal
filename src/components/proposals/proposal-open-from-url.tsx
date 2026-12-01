"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { PROPOSAL_PARAM } from "@/constants/proposals";
import { showRequestErrorToast } from "@/lib/toast";
import type { ProposalOpenFromUrlProps } from "@/types/proposal";

/**
 * Opens the proposal in ?proposal= (from a notification), then removes it from the URL. If it isn't
 * loaded yet, loads the list once more before saying it's gone. Rendered inside <Suspense> so the
 * rest of the page can prerender.
 */
export default function ProposalOpenFromUrl({
  proposals,
  isLoading,
  onReloadProposals,
  onOpenProposal,
}: ProposalOpenFromUrlProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const reloadedProposalIdRef = useRef<string | null>(null);

  const proposalId = searchParams.get(PROPOSAL_PARAM);

  useEffect(() => {
    if (!proposalId) {
      reloadedProposalIdRef.current = null;
      return;
    }
    if (isLoading) {
      return;
    }
    if (proposals.some((proposal) => proposal.id === proposalId)) {
      onOpenProposal(proposalId);
      router.replace(pathname, { scroll: false });
      return;
    }
    if (reloadedProposalIdRef.current === proposalId) {
      return;
    }
    reloadedProposalIdRef.current = proposalId;
    void onReloadProposals().then((reloadedProposals) => {
      // Null means it couldn't load, and that error is already shown.
      if (reloadedProposals?.some((proposal) => proposal.id === proposalId)) {
        return;
      }
      if (reloadedProposals) {
        showRequestErrorToast({ code: "P0002", message: "Proposal not found." }, "open this proposal");
      }
      router.replace(pathname, { scroll: false });
    });
  }, [proposalId, proposals, isLoading, onReloadProposals, onOpenProposal, router, pathname]);

  return null;
}
