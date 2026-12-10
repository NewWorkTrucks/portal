import { TriangleAlert } from "lucide-react";
import type { RequestErrorDescription } from "@/types/request-error";

type RequestErrorNoticeProps = {
  error: RequestErrorDescription;
  className?: string;
};

/** An inline failure: the plain cause and next step, with the raw error behind "Technical details". */
export default function RequestErrorNotice({ error, className }: RequestErrorNoticeProps) {
  return (
    <div role="alert" className={`flex flex-col gap-1 rounded-md border border-destructive/40 bg-card p-3 text-sm ${className ?? ""}`}>
      <p className="flex items-center gap-2 font-medium">
        <TriangleAlert aria-hidden className="size-4 shrink-0 text-destructive" />
        {error.title}
      </p>
      <p className="text-muted-foreground">{error.description}</p>
      {error.technicalDetails && (
        <details className="text-xs text-muted-foreground">
          <summary className="w-fit cursor-pointer select-none hover:text-foreground">Technical details</summary>
          <p className="mt-1.5 rounded bg-muted px-2 py-1.5 font-mono break-all">{error.technicalDetails}</p>
        </details>
      )}
    </div>
  );
}
