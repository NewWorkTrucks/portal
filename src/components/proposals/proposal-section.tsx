"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import ProposalListItemText from "@/components/proposals/proposal-list-item-text";
import { isProposalOpen } from "@/lib/proposals";
import { cn } from "@/lib/utils";
import type { ProposalSectionProps } from "@/types/proposal";

/** One collapsible list of proposals with a count. An empty list isn't shown at all. */
export default function ProposalSection({
  title,
  description,
  proposals,
  isDefaultOpen,
  isForcedOpen,
  selectedProposalId,
  getPersonName,
  onSelectProposal,
  renderRowActions,
  children,
  tourTarget,
}: ProposalSectionProps) {
  const [isOpenByChoice, setIsOpenByChoice] = useState<boolean | null>(null);

  const isOpen = isForcedOpen || (isOpenByChoice ?? isDefaultOpen);
  const ChevronIcon = isOpen ? ChevronDown : ChevronRight;

  function handleClickSectionHeader() {
    // A forced-open section can't be closed, so the click isn't remembered for later either.
    if (!isForcedOpen) {
      setIsOpenByChoice(!isOpen);
    }
  }

  if (proposals.length === 0) {
    return null;
  }

  return (
    <section data-tour={tourTarget} className="flex flex-col gap-2">
      <h2 className="text-sm font-medium text-muted-foreground">
        <button
          type="button"
          onClick={handleClickSectionHeader}
          aria-expanded={isOpen}
          aria-disabled={isForcedOpen || undefined}
          className="flex w-full items-center gap-2 rounded-md py-1 text-left outline-offset-2 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <ChevronIcon aria-hidden className="size-4" />
          {title}
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums">{proposals.length}</span>
        </button>
      </h2>
      {isOpen && (
        <>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
          {children}
          <ul className="flex flex-col gap-1">
            {proposals.map((proposal) => (
              <li
                key={proposal.id}
                className={cn(
                  "flex flex-wrap items-center rounded-md border text-sm transition-colors hover:bg-muted",
                  proposal.id === selectedProposalId && "border-primary bg-muted",
                  !isProposalOpen(proposal) && "text-muted-foreground",
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectProposal(proposal.id)}
                  aria-current={proposal.id === selectedProposalId ? "true" : undefined}
                  className="flex min-w-0 grow basis-56 flex-col gap-0.5 rounded-md px-3 py-2 text-left"
                >
                  <ProposalListItemText proposal={proposal} getPersonName={getPersonName} />
                </button>
                {renderRowActions?.(proposal)}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
