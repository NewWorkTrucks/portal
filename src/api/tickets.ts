import { MOCK_KANBAN_TASKS } from "@/data/mock-kanban-tasks";
import { getCurrentTwoFactorStep } from "@/api/two-factor";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { DataMode } from "@/types/data-mode";

export type TicketLookup =
  | { status: "found"; taskId: string; businessId: string }
  | { status: "signed-out" }
  | { status: "not-found" };

/**
 * Finds a ticket by its label for a shared link. Signed-out visitors are told to sign in. The database
 * answers "not found" both for missing tickets and for tickets this person can't see.
 */
export async function findTicket(ticketLabel: string, dataMode: DataMode): Promise<TicketLookup> {
  if (dataMode === "mock") {
    const mockTask = MOCK_KANBAN_TASKS.find((task) => task.ticketLabel === ticketLabel);
    return mockTask ? { status: "found", taskId: mockTask.id, businessId: mockTask.businessId } : { status: "not-found" };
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
  return found ? { status: "found", ...found } : { status: "not-found" };
}
