"use client";

import { CheckCircle2, Clock, ListFilter, MessageCircle, Undo2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PROPOSAL_STATUS_LABELS } from "@/constants/proposals";
import { toggleListValue } from "@/lib/kanban-filters";
import { cn } from "@/lib/utils";
import type { ProposalStatus, ProposalStatusFilterProps } from "@/types/proposal";

const PROPOSAL_STATUS_ORDER: ProposalStatus[] = ["pending", "changes-requested", "approved", "declined", "withdrawn"];

const PROPOSAL_STATUS_ICONS: Record<ProposalStatus, typeof Clock> = {
  pending: Clock,
  "changes-requested": MessageCircle,
  approved: CheckCircle2,
  declined: XCircle,
  withdrawn: Undo2,
};

/** The status filter for every list on the proposals page. */
export default function ProposalStatusFilter({ statusFilters, onChangeStatusFilters }: ProposalStatusFilterProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" className={cn(statusFilters.length > 0 && "border-primary/50 bg-primary/5")} />}>
        <ListFilter aria-hidden />
        Status{statusFilters.length > 0 && `: ${statusFilters.length}`}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Status</DropdownMenuLabel>
          {PROPOSAL_STATUS_ORDER.map((status) => {
            const StatusIcon = PROPOSAL_STATUS_ICONS[status];
            return (
              <DropdownMenuCheckboxItem
                key={status}
                checked={statusFilters.includes(status)}
                onCheckedChange={() => onChangeStatusFilters(toggleListValue(statusFilters, status))}
              >
                <StatusIcon aria-hidden />
                {PROPOSAL_STATUS_LABELS[status]}
              </DropdownMenuCheckboxItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
