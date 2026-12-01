import { Check } from "lucide-react";
import UserAvatar from "@/components/user-avatar";
import type { AttendedAvatarProps } from "@/types/meeting";

/** A person's avatar, with a checkmark on it once they've marked that they attended. */
export default function AttendedAvatar({ name, isAttended }: AttendedAvatarProps) {
  return (
    <span className="relative inline-flex shrink-0">
      <UserAvatar name={name} size="default" />
      {isAttended && (
        <span
          aria-hidden
          className="absolute -right-0.5 -bottom-0.5 flex size-3.5 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-popover"
        >
          <Check className="size-2.5" strokeWidth={3} />
        </span>
      )}
    </span>
  );
}
