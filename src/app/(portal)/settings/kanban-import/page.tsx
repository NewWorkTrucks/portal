import SettingsPermissionGate from "@/components/settings/settings-permission-gate";
import MondayImportSettingsSection from "@/components/settings/monday-import-settings-section";

export default function KanbanImportSettingsPage() {
  return (
    <SettingsPermissionGate permission="portal_settings">
      <MondayImportSettingsSection />
    </SettingsPermissionGate>
  );
}
