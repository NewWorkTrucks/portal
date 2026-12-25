import AccessLogVisitRecorder from "@/components/access-log/access-log-visit-recorder";
import TwoFactorReminder from "@/components/auth/two-factor-reminder";
import { PortalFeaturesProvider } from "@/components/portal-features-provider";
import { PortalCurrentUserProvider } from "@/components/portal-current-user-provider";
import { PortalKanbanDataClientProvider } from "@/components/portal-kanban-data-client-provider";
import { PortalKanbanIdentityProvider } from "@/components/portal-kanban-identity-provider";
import { ProposalsProvider } from "@/components/proposals/proposals-provider";
import PushPromptBanner from "@/components/notifications/push-prompt-banner";
import AppHeader from "@/components/layout/app-header";
import PortalSidebar from "@/components/layout/portal-sidebar";

/**
 * Every signed-in portal page: who the user is (mock or live), a full-height left navigation
 * from md up, and the header above the page content.
 */
export default function PortalLayout({ children }: LayoutProps<"/">) {
  return (
    <PortalCurrentUserProvider>
      <PortalKanbanIdentityProvider>
        <PortalKanbanDataClientProvider>
          <PortalFeaturesProvider>
            <ProposalsProvider>
              <AccessLogVisitRecorder />
              <TwoFactorReminder />
              <div className="flex min-h-0 flex-1">
                <PortalSidebar />
                <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                  <AppHeader />
                  <PushPromptBanner />
                  {/* "relative" keeps hidden screen-reader text inside this scroll area, so it can't make the page taller. */}
                  <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">{children}</div>
                </div>
              </div>
            </ProposalsProvider>
          </PortalFeaturesProvider>
        </PortalKanbanDataClientProvider>
      </PortalKanbanIdentityProvider>
    </PortalCurrentUserProvider>
  );
}
