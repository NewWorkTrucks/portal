import SettingsPermissionGate from "@/components/settings/settings-permission-gate";
import TeamSettingsSection from "@/components/settings/team-settings-section";

export default function TeamSettingsPage() {
  return (
    <SettingsPermissionGate permission="people">
      <TeamSettingsSection />
    </SettingsPermissionGate>
  );
}
