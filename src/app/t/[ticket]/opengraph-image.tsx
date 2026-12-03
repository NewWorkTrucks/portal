import { ImageResponse } from "next/og";
import { parseTicketLabel } from "@/lib/ticket-label";

// The preview chat apps show for a shared ticket: the portal, the number and "sign in", nothing else.
export const alt = "FFL Operations Portal ticket";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function TicketPreviewImage({ params }: { params: Promise<{ ticket: string }> }) {
  const { ticket } = await params;
  const ticketLabel = parseTicketLabel(ticket) ?? "Ticket";

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          padding: 80,
          background: "#f4f1ea",
          color: "#1f2a24",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 32, color: "#4b5b52" }}>FFL Operations Portal</div>
        <div style={{ display: "flex", fontSize: 136, fontWeight: 700, marginTop: 24 }}>{ticketLabel}</div>
        <div style={{ display: "flex", fontSize: 36, marginTop: 32, color: "#4b5b52" }}>Sign in to view this ticket</div>
      </div>
    ),
    { ...size },
  );
}
