import type { Metadata } from "next";
import PortalFeatureGate from "@/components/portal-feature-gate";
import ProposalsView from "@/components/proposals/proposals-view";

export const metadata: Metadata = {
  title: "Proposals",
};

/** Proposals (US-3.9). The database decides who sees and acts on each one. */
export default function ProposalsPage() {
  return (
    <PortalFeatureGate feature="proposals" isPage>
      <ProposalsView />
    </PortalFeatureGate>
  );
}
