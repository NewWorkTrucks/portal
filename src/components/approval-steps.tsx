import { ArrowRight, Check, Clock, CornerUpLeft, SkipForward } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import PersonName from "@/components/people/person-name";
import { cn } from "@/lib/utils";
import type { ApprovalStep, ApprovalStepsProps } from "@/types/kanban-review";

const STATE_DESCRIPTIONS: Record<ApprovalStep["state"], string> = {
  approved: "approved",
  current: "to approve now",
  later: "approves later",
  returned: "returned it",
  skipped: "skipped",
};

/** An approval chain drawn as a row: what comes first, each approver in order, and where it ends. */
export default function ApprovalSteps({ label, leading, steps, trailing }: ApprovalStepsProps) {
  function renderArrow(): ReactNode {
    return <ArrowRight aria-hidden className="size-4 text-muted-foreground" />;
  }

  return (
    <section aria-label={label} className="flex flex-wrap items-center gap-2 text-sm">
      {leading}
      {steps.map((step) => (
        <Fragment key={step.key}>
          {renderArrow()}
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-md border px-2 py-1",
              step.state === "approved" && "border-emerald-500/50 text-emerald-700 dark:text-emerald-400",
              step.state === "current" && "border-amber-500/60",
              step.state === "later" && "text-muted-foreground",
              step.state === "returned" && "border-destructive/60 text-destructive",
              step.state === "skipped" && "border-dashed text-muted-foreground",
            )}
          >
            {step.state === "approved" && <Check aria-hidden className="size-4" />}
            {step.state === "returned" && <CornerUpLeft aria-hidden className="size-4" />}
            {step.state === "skipped" && <SkipForward aria-hidden className="size-4" />}
            {(step.state === "current" || step.state === "later") && <Clock aria-hidden className="size-4" />}
            <PersonName name={step.name} personId={step.personId} />
            {step.state === "skipped" || step.state === "returned" ? (
              <span>· {step.state}</span>
            ) : (
              <span className="sr-only">{STATE_DESCRIPTIONS[step.state]}</span>
            )}
          </span>
        </Fragment>
      ))}
      {trailing && (
        <>
          {renderArrow()}
          {trailing}
        </>
      )}
    </section>
  );
}
