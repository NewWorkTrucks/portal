"use client";

import { CheckCircle2, Clock, MessageCircle, Search, Undo2, UserRound, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import UserAvatar from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { PROPOSAL_STATUS_LABELS } from "@/constants/proposals";
import { toggleListValue } from "@/lib/kanban-filters";
import { isProposalOpen } from "@/lib/proposals";
import { cn } from "@/lib/utils";
import type { Proposal, ProposalStatus } from "@/types/proposal";
import type { TeamMember } from "@/types/team";

const PROPOSAL_STATUS_ORDER: ProposalStatus[] = ["pending", "changes-requested", "approved", "declined", "withdrawn"];

const PROPOSAL_STATUS_ICONS: Record<ProposalStatus, typeof Clock> = {
  pending: Clock,
  "changes-requested": MessageCircle,
  approved: CheckCircle2,
  declined: XCircle,
  withdrawn: Undo2,
};

type AdminProposalListProps = {
  /** Proposals outside the admin's own chain. */
  proposals: Proposal[];
  teamMembers: TeamMember[];
  selectedProposalId: string | null;
  onSelectProposal: (proposalId: string) => void;
};

/** Admins' read-only list of proposals outside their chain, with status, proposer and title filters. */
export default function AdminProposalList({
  proposals,
  teamMembers,
  selectedProposalId,
  onSelectProposal,
}: AdminProposalListProps) {
  const [searchText, setSearchText] = useState("");
  const [statusFilters, setStatusFilters] = useState<ProposalStatus[]>([]);
  const [proposerFilters, setProposerFilters] = useState<string[]>([]);

  const proposerIdsInList = useMemo(
    () => new Set(proposals.map((proposal) => proposal.proposedById)),
    [proposals],
  );
  const proposerOptions = useMemo(
    () => teamMembers.filter((teamMember) => proposerIdsInList.has(teamMember.id)),
    [teamMembers, proposerIdsInList],
  );
  const visibleProposals = useMemo(() => {
    const normalizedSearchText = searchText.trim().toLowerCase();
    return proposals.filter(
      (proposal) =>
        (!normalizedSearchText || proposal.title.toLowerCase().includes(normalizedSearchText)) &&
        (statusFilters.length === 0 || statusFilters.includes(proposal.status)) &&
        (proposerFilters.length === 0 || proposerFilters.includes(proposal.proposedById)),
    );
  }, [proposals, searchText, statusFilters, proposerFilters]);

  function getPersonName(personId: string): string {
    return teamMembers.find((teamMember) => teamMember.id === personId)?.name ?? "Someone";
  }

  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium text-muted-foreground">
          All other proposals ({visibleProposals.length}
          {visibleProposals.length !== proposals.length && ` of ${proposals.length}`})
        </h2>
        <p className="text-xs text-muted-foreground">Admins can read these. They aren&apos;t in their approval chain.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-40 flex-1">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search titles"
            aria-label="Search proposal titles"
            className="pl-8"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="sm" className={cn(statusFilters.length > 0 && "border-primary/50 bg-primary/5")} />}>
            <Clock aria-hidden />
            Status{statusFilters.length > 0 && `: ${statusFilters.length}`}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Status</DropdownMenuLabel>
              {PROPOSAL_STATUS_ORDER.map((status) => {
                const StatusIcon = PROPOSAL_STATUS_ICONS[status];
                return (
                  <DropdownMenuCheckboxItem
                    key={status}
                    checked={statusFilters.includes(status)}
                    onCheckedChange={() => setStatusFilters(toggleListValue(statusFilters, status))}
                  >
                    <StatusIcon aria-hidden />
                    {PROPOSAL_STATUS_LABELS[status]}
                  </DropdownMenuCheckboxItem>
                );
              })}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>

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
                  onCheckedChange={() => setProposerFilters(toggleListValue(proposerFilters, proposerOption.id))}
                >
                  <UserAvatar name={proposerOption.name} className="size-5" />
                  {proposerOption.name}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {visibleProposals.length === 0 ? (
        <p className="text-sm text-muted-foreground">No proposals match these filters.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {visibleProposals.map((proposal) => (
            <li key={proposal.id}>
              <button
                type="button"
                onClick={() => onSelectProposal(proposal.id)}
                aria-current={proposal.id === selectedProposalId ? "true" : undefined}
                className={cn(
                  "flex w-full flex-col gap-0.5 rounded-md border px-3 py-2 text-left text-sm transition-colors hover:bg-muted",
                  proposal.id === selectedProposalId && "border-primary bg-muted",
                  !isProposalOpen(proposal) && "text-muted-foreground",
                )}
              >
                <span className="font-medium">{proposal.title}</span>
                <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {getPersonName(proposal.proposedById)}
                  <Badge variant="outline">{PROPOSAL_STATUS_LABELS[proposal.status]}</Badge>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
