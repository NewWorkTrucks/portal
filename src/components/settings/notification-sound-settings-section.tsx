"use client";

import { Play } from "lucide-react";
import SettingsRow from "@/components/settings/settings-row";
import SettingsSection from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { NOTIFICATION_SOUND_CATEGORIES, NOTIFICATION_SOUND_OPTIONS } from "@/constants/notification-sounds";
import { useNotificationSoundPreferences } from "@/hooks/use-notification-sound-preferences";
import { playNotificationSound } from "@/lib/notification-sound-player";
import type { NotificationSoundCategory, NotificationSoundChoice } from "@/types/notification-sounds";

const SWITCH_ID = "settings-notification-sounds";

/** The sound each kind of notification makes while the portal is open. Saved on this device only. */
export default function NotificationSoundSettingsSection() {
  const { soundPreferences, setSoundPreferences } = useNotificationSoundPreferences();

  function handleChangeSound(category: NotificationSoundCategory, choice: NotificationSoundChoice) {
    setSoundPreferences({ ...soundPreferences, choices: { ...soundPreferences.choices, [category]: choice } });
  }

  return (
    <SettingsSection
      title="Notification sounds"
      description="What you hear when something new arrives while the portal is open. Saved on this device only."
    >
      <SettingsRow
        controlId={SWITCH_ID}
        label="Play sounds"
        description="One sound at a time, the most urgent first."
      >
        <Switch
          id={SWITCH_ID}
          aria-labelledby={`${SWITCH_ID}-label`}
          aria-describedby={`${SWITCH_ID}-description`}
          checked={soundPreferences.isOn}
          onCheckedChange={(isOn) => setSoundPreferences({ ...soundPreferences, isOn })}
        />
      </SettingsRow>
      {NOTIFICATION_SOUND_CATEGORIES.map(({ category, label, description }) => {
        const controlId = `settings-sound-${category}`;
        const choice = soundPreferences.choices[category];
        return (
          <SettingsRow key={category} controlId={controlId} label={label} description={description}>
            <div className="flex items-center gap-2">
              <Select
                items={NOTIFICATION_SOUND_OPTIONS}
                value={choice}
                disabled={!soundPreferences.isOn}
                onValueChange={(nextChoice) => nextChoice && handleChangeSound(category, nextChoice)}
              >
                <SelectTrigger id={controlId} className="w-40" aria-describedby={`${controlId}-description`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {NOTIFICATION_SOUND_OPTIONS.map(({ value, label: soundLabel, Icon }) => (
                    <SelectItem key={value} value={value}>
                      <Icon aria-hidden />
                      {soundLabel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Play the sound for ${label}`}
                disabled={!soundPreferences.isOn || choice === "none"}
                onClick={() => choice !== "none" && void playNotificationSound(choice)}
              >
                <Play aria-hidden />
              </Button>
            </div>
          </SettingsRow>
        );
      })}
    </SettingsSection>
  );
}
