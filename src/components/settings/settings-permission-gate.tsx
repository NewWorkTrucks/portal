"use client";

import type { ReactNode } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import SettingsSection from "@/components/settings/settings-section";
import { PERMISSION_DEFINITIONS } from "@/constants/permissions";
import type { PermissionKey } from "@/types/permissions";

type SettingsPermissionGateProps = {
  /** The permission needed to open the page. Without one, only admins can. */
  permission?: PermissionKey;
  children: ReactNode;
};

/** Hides a settings page from people without its permission. This is display only: the database enforces it. */
export default function SettingsPermissionGate({ permission, children }: SettingsPermissionGateProps) {
  const { currentUser, currentBusiness, hasPermission } = useCurrentUser();

  const isAllowed = permission ? hasPermission(permission) : currentUser.role === "admin";
  if (isAllowed) {
    return children;
  }

  return (
    <SettingsSection
      title={permission ? "Permission needed" : "Admins only"}
      description={
        permission
          ? `You need the ${PERMISSION_DEFINITIONS[permission].label} permission in ${currentBusiness.shortName} to open this page.`
          : `Only admins can open this page in ${currentBusiness.shortName}.`
      }
    >
      <p className="text-sm text-muted-foreground">Ask an admin if you need access.</p>
    </SettingsSection>
  );
}
