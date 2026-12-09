import PermissionsSettingsSection from "@/components/settings/permissions-settings-section";
import SettingsPermissionGate from "@/components/settings/settings-permission-gate";

export default function PermissionsSettingsPage() {
  return (
    <SettingsPermissionGate>
      <PermissionsSettingsSection />
    </SettingsPermissionGate>
  );
}
