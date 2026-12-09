import SettingsPermissionGate from "@/components/settings/settings-permission-gate";
import WeeklyReportsSettingsSection from "@/components/settings/weekly-reports-settings-section";

export default function WeeklyReportsSettingsPage() {
  return (
    <SettingsPermissionGate permission="portal_settings">
      <WeeklyReportsSettingsSection />
    </SettingsPermissionGate>
  );
}
