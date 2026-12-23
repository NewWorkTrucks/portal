"use client";

import { UserRound } from "lucide-react";
import { useMemo } from "react";
import UserAvatar from "@/components/user-avatar";
import ProposalSection from "@/components/proposals/proposal-section";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toggleListValue } from "@/lib/kanban-filters";
import { cn } from "@/lib/utils";
import type { AdminProposalListProps } from "@/types/proposal";

/** Admins' list of proposals outside their chain, with its own proposer filter. */
export default function AdminProposalList({
  proposals,
  visibleProposals,
  teamMembers,
  proposerFilters,
  onChangeProposerFilters,
  isForcedOpen,
  selectedProposalId,
  getPersonName,
  onSelectProposal,
}: AdminProposalListProps) {
  const proposerIdsInList = useMemo(
    () => new Set(proposals.map((proposal) => proposal.proposedById)),
    [proposals],
  );
  const proposerOptions = useMemo(
    // Ticked people stay listed, so they can always be unticked.
    () => teamMembers.filter((teamMember) => proposerIdsInList.has(teamMember.id) || proposerFilters.includes(teamMember.id)),
    [teamMembers, proposerIdsInList, proposerFilters],
  );

  return (
    <ProposalSection
      title="All other proposals"
      description="Outside your approval chain. You can act for an approver, after confirming."
      proposals={visibleProposals}
      isDefaultOpen={false}
      isForcedOpen={isForcedOpen}
      selectedProposalId={selectedProposalId}
      getPersonName={getPersonName}
      onSelectProposal={onSelectProposal}
      tourTarget="proposals-all"
    >
      <div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="sm" className={cn(proposerFilters.length > 0 && "border-primary/50 bg-primary/5")} />}>
            <UserRound aria-hidden />
            Proposer{proposerFilters.length > 0 && `: ${proposerFilters.length}`}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Proposer</DropdownMenuLabel>
              {proposerOptions.map((proposerOption) => (
                <DropdownMenuCheckboxItem
                  key={proposerOption.id}
                  checked={proposerFilters.includes(proposerOption.id)}
                  onCheckedChange={() => onChangeProposerFilters(toggleListValue(proposerFilters, proposerOption.id))}
                >
                  <UserAvatar name={proposerOption.name} className="size-5" />
                  {proposerOption.name}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </ProposalSection>
  );
}
