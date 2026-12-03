import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import TicketLinkRedirect from "@/components/tickets/ticket-link-redirect";
import { parseTicketLabel } from "@/lib/ticket-label";

/**
 * A shared ticket link (decided 2026-12-03). Only the ticket number is public: the page sends people
 * with access to the card, and everyone else gets a short note. Search engines are kept out.
 */
export async function generateMetadata({ params }: PageProps<"/t/[ticket]">): Promise<Metadata> {
  const { ticket } = await params;
  const ticketLabel = parseTicketLabel(ticket);
  return {
    title: ticketLabel ? `${ticketLabel} · FFL Portal` : "FFL Portal",
    robots: { index: false, follow: false },
  };
}

export default async function TicketLinkPage({ params }: PageProps<"/t/[ticket]">) {
  // Rendered per request: the page reads the address and the signed-in session, so it can't be built ahead.
  await connection();
  const { ticket } = await params;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 p-6">
      {/* The page reads the URL, so it can only be built with this inside <Suspense>, as the login page does. */}
      <Suspense fallback={null}>
        <TicketLinkRedirect ticketLabel={parseTicketLabel(ticket)} />
      </Suspense>
    </main>
  );
}
