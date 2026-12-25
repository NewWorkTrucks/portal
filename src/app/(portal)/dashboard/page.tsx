import type { Metadata } from "next";
import { Suspense } from "react";
import LeadershipDashboard from "@/components/dashboard/leadership-dashboard";
import WaitingOnYouPanel from "@/components/dashboard/waiting-on-you-panel";
import { PortalKanbanBoardDataProvider } from "@/components/portal-kanban-board-data-provider";
import PersonalDashboard from "@/components/dashboard/personal-dashboard";
import PageTour from "@/components/tour/page-tour";
import PageTourButton from "@/components/tour/page-tour-button";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header>
        <div className="flex items-center gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Dashboard</h1>
          <PageTourButton page="dashboard" />
        </div>
        <p className="text-sm text-muted-foreground">
          What needs attention across the board, refreshed each time you open it. Times are US Central.
        </p>
      </header>

      {/* The board data is read in the browser, so the rest of the page doesn't wait for it. */}
      <Suspense fallback={null}>
        <PortalKanbanBoardDataProvider>
          <WaitingOnYouPanel />
        </PortalKanbanBoardDataProvider>
      </Suspense>
      <PersonalDashboard />
      <LeadershipDashboard />
      <PageTour page="dashboard" />
    </main>
  );
}
