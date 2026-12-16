import BoardSettingsSection from "@/components/settings/board-settings-section";
import CompanyDaysOffSettingsSection from "@/components/settings/company-days-off-settings-section";
import PortalFeaturesSettingsSection from "@/components/settings/portal-features-settings-section";

export default function BoardSettingsPage() {
  return (
    <>
      <BoardSettingsSection />
      <CompanyDaysOffSettingsSection />
      <PortalFeaturesSettingsSection />
    </>
  );
}
