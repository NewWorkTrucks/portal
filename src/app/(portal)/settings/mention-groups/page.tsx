import SettingsPermissionGate from "@/components/settings/settings-permission-gate";
import MentionGroupsSettingsSection from "@/components/settings/mention-groups-settings-section";

export default function MentionGroupsSettingsPage() {
  return (
    <SettingsPermissionGate permission="people">
      <MentionGroupsSettingsSection />
    </SettingsPermissionGate>
  );
}
