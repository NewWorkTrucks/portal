import { MOCK_KANBAN_TASKS, MOCK_NO_ACCESS_TICKET_LABEL } from "@/data/mock-kanban-tasks";
import { getCurrentTwoFactorStep } from "@/api/two-factor";
import { isMissingDatabaseObjectError } from "@/lib/request-error";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { DataMode } from "@/types/data-mode";

export type TicketLookup =
  | { status: "found"; taskId: string; businessId: string }
  | { status: "signed-out" }
  | { status: "no-access" }
  /** isAccessUnknown: the database can't yet tell a missing ticket from one this person can't see. */
  | { status: "not-found"; isAccessUnknown?: boolean };

/**
 * Finds a ticket by its label for a shared link. Signed-out visitors are told to sign in. A ticket that
 * exists but that this person can't see is "no-access".
 */
export async function findTicket(ticketLabel: string, dataMode: DataMode): Promise<TicketLookup> {
  if (dataMode === "mock") {
    const mockTask = MOCK_KANBAN_TASKS.find((task) => task.ticketLabel === ticketLabel);
    if (mockTask) {
      return { status: "found", taskId: mockTask.id, businessId: mockTask.businessId };
    }
    return { status: ticketLabel === MOCK_NO_ACCESS_TICKET_LABEL ? "no-access" : "not-found" };
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { status: "signed-out" };
  }
  const { data: sessionData } = await supabase.auth.getSession();
  // A session still waiting for its two-factor code counts as signed out, so the page offers sign-in.
  if (!sessionData.session || (await getCurrentTwoFactorStep()) === "code") {
    return { status: "signed-out" };
  }

  const { data, error } = await supabase.rpc("kanban_find_ticket", { p_label: ticketLabel });
  if (error) {
    throw error;
  }
  const found = data as { taskId: string; businessId: string } | null;
  if (found) {
    return { status: "found", ...found };
  }

  const { data: ticketExists, error: existsError } = await supabase.rpc("kanban_ticket_exists", {
    p_label: ticketLabel,
  });
  if (existsError) {
    // The database update that adds this function may not be applied yet.
    if (isMissingDatabaseObjectError(existsError)) {
      return { status: "not-found", isAccessUnknown: true };
    }
    throw existsError;
  }
  // Null means the database won't say, as for a proposal's number.
  if (ticketExists === null) {
    return { status: "not-found", isAccessUnknown: true };
  }
  return { status: ticketExists ? "no-access" : "not-found" };
}
