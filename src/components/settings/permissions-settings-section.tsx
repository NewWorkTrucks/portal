"use client";

import PermissionGrantsForm from "@/components/forms/permission-grants-form";
import { useCurrentUser } from "@/components/current-user-provider";
import SettingsSection from "@/components/settings/settings-section";
import { PERMISSION_KEYS, type PermissionGrantsByPermission } from "@/types/permissions";

/**
 * Admins only: who holds each extra permission in the current business. Admins hold all of them,
 * so they are not listed here. Changes apply to the business shown in the switcher.
 */
export default function PermissionsSettingsSection() {
  const { teamMembers, currentBusiness, permissionGrants, updatePermissionGrants } = useCurrentUser();

  const personOptions = teamMembers
    .filter((teamMember) => teamMember.businessIds.includes(currentBusiness.id) && teamMember.role !== "admin")
    .map((teamMember) => ({ id: teamMember.id, name: teamMember.name }));
  const personIdsInBusiness = new Set(personOptions.map((personOption) => personOption.id));

  const initialValues = Object.fromEntries(
    PERMISSION_KEYS.map((permission) => [
      permission,
      permissionGrants
        .filter(
          (permissionGrant) =>
            permissionGrant.businessId === currentBusiness.id &&
            permissionGrant.permission === permission &&
            personIdsInBusiness.has(permissionGrant.userId),
        )
        .map((permissionGrant) => permissionGrant.userId),
    ]),
  ) as PermissionGrantsByPermission;

  return (
    <SettingsSection
      title={`Permissions · ${currentBusiness.shortName}`}
      description="Choose who holds each extra permission in this business. Admins have all of them. Changes apply only to this business."
    >
      <PermissionGrantsForm
        key={currentBusiness.id}
        initialValues={initialValues}
        personOptions={personOptions}
        onSubmit={updatePermissionGrants}
      />
    </SettingsSection>
  );
}
