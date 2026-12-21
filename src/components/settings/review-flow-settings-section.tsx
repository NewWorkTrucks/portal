"use client";

import { UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { getReviewFlows, setReviewFlow } from "@/api/review-flow";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import ReviewApproversDialog from "@/components/kanban/review-approvers-dialog";
import SettingsSection from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/user-avatar";
import { getMockReviewFlowNames, setMockReviewFlowNames } from "@/data/mock-review-flow";
import { showRequestErrorToast } from "@/lib/toast";
import type { ReviewApproversFormValues } from "@/types/kanban-review";

/** Admins: the current business's extra approvers after the usual reviewer. */
export default function ReviewFlowSettingsSection() {
  const { currentUser, currentBusiness, teamMembers } = useCurrentUser();
  const { dataMode } = useDataMode();

  // Kept with its business, so switching business never shows the previous one's list.
  const [loadedFlow, setLoadedFlow] = useState<{ businessId: string; approverIds: string[] } | null>(null);
  const [mockRevision, setMockRevision] = useState(0);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const businessId = currentBusiness.id;
  const isAdmin = currentUser.role === "admin";
  const businessMembers = teamMembers.filter((teamMember) => teamMember.businessIds.includes(businessId));
  const approverIds =
    dataMode === "live"
      ? loadedFlow?.businessId === businessId
        ? loadedFlow.approverIds
        : null
      : getMockReviewFlowNames(businessId).flatMap(
          (name) => businessMembers.find((teamMember) => teamMember.name === name)?.id ?? [],
        );
  const approvers = (approverIds ?? []).flatMap(
    (approverId) => businessMembers.find((teamMember) => teamMember.id === approverId) ?? [],
  );

  async function handleSaveApprovers({ approverIds: savedApproverIds }: ReviewApproversFormValues) {
    const nextApproverIds = savedApproverIds ?? [];
    if (dataMode !== "live") {
      // Mock mode: kept in this browser tab only.
      setMockReviewFlowNames(
        businessId,
        nextApproverIds.flatMap((approverId) => businessMembers.find((teamMember) => teamMember.id === approverId)?.name ?? []),
      );
      setMockRevision(mockRevision + 1);
      setIsDialogOpen(false);
      return;
    }
    try {
      await setReviewFlow(businessId, nextApproverIds);
      setLoadedFlow({ businessId, approverIds: nextApproverIds });
      setIsDialogOpen(false);
    } catch (saveError) {
      showRequestErrorToast(saveError, "change who approves cards");
    }
  }

  useEffect(() => {
    if (dataMode !== "live" || !isAdmin) {
      return;
    }
    let isCancelled = false;
    getReviewFlows([businessId])
      .then((reviewFlows) => {
        if (!isCancelled) {
          setLoadedFlow({ businessId, approverIds: reviewFlows[businessId] ?? [] });
        }
      })
      .catch((loadError: unknown) => {
        if (!isCancelled) {
          showRequestErrorToast(loadError, "load who approves cards");
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [businessId, dataMode, isAdmin]);

  if (!isAdmin) {
    return null;
  }

  return (
    <SettingsSection
      title="Card approvals"
      description={`Admins only. Extra approvers after the usual reviewer, for every ${currentBusiness.shortName} card without its own list.`}
    >
      {approverIds === null ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading…
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {approvers.length === 0 ? (
            <p className="text-sm text-muted-foreground">One-step review: only the usual reviewer approves.</p>
          ) : (
            <ol className="flex flex-wrap items-center gap-2 text-sm">
              {approvers.map((approver, approverIndex) => (
                <li key={approver.id} className="flex items-center gap-1.5 rounded-md border px-2 py-1">
                  <span className="text-muted-foreground">{approverIndex + 1}.</span>
                  <UserAvatar name={approver.name} className="size-5" />
                  {approver.name}
                </li>
              ))}
            </ol>
          )}
          <Button variant="outline" onClick={() => setIsDialogOpen(true)}>
            <UsersRound aria-hidden />
            Change approvers
          </Button>
        </div>
      )}
      <ReviewApproversDialog
        title="Extra approvers"
        description={`They approve ${currentBusiness.shortName} cards after the usual reviewer. Cards already in review follow the new list.`}
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        initialValues={{ approverIds: approverIds ?? [], note: "" }}
        candidates={businessMembers}
        isNoteRequired={false}
        canUseDefault={false}
        onSubmit={handleSaveApprovers}
      />
    </SettingsSection>
  );
}
