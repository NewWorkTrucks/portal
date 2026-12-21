import NotificationSoundSettingsSection from "@/components/settings/notification-sound-settings-section";
import PushNotificationSettingsSection from "@/components/settings/push-notification-settings-section";
import NotificationSettingsSection from "@/components/settings/notification-settings-section";

export default function NotificationSettingsPage() {
  return (
    <>
      <NotificationSettingsSection />
      <PushNotificationSettingsSection />
      <NotificationSoundSettingsSection />
    </>
  );
}
