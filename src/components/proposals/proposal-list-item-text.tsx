"use client";

import RelativeDate from "@/components/relative-date";
import { Badge } from "@/components/ui/badge";
import { PROPOSAL_STATUS_CLASS_NAMES, PROPOSAL_STATUS_LABELS } from "@/constants/proposals";
import { getNextActionPersonId } from "@/lib/proposals";
import type { Proposal } from "@/types/proposal";

type ProposalListItemTextProps = {
  proposal: Proposal;
  getPersonName: (personId: string) => string;
};

/** A proposal's line in a list: its ticket and title, then proposer, when, status and who acts next. */
export default function ProposalListItemText({ proposal, getPersonName }: ProposalListItemTextProps) {
  const nextActionPersonId = getNextActionPersonId(proposal);
  return (
    <>
      <span className="font-medium">
        <span className="mr-2 font-mono text-xs font-normal text-muted-foreground">{proposal.ticketLabel}</span>
        {proposal.title}
      </span>
      <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {getPersonName(proposal.proposedById)}
        <RelativeDate date={proposal.createdAt} />
        <Badge variant="outline" className={PROPOSAL_STATUS_CLASS_NAMES[proposal.status]}>{PROPOSAL_STATUS_LABELS[proposal.status]}</Badge>
        {nextActionPersonId && (
          <span>
            Next: {getPersonName(nextActionPersonId)}{" "}
            {proposal.status === "changes-requested" ? "to update it" : "to approve"}
          </span>
        )}
      </span>
    </>
  );
}
