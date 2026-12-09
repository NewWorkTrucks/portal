import { PERMISSION_KEYS, type PermissionGrant, type PermissionGrantsByPermission, type PermissionKey } from "@/types/permissions";
import type { PortalRole } from "@/types/roles";

/**
 * Whether a person holds a permission in a business. Admins hold every permission; everyone else
 * holds it only through a grant in that business. Mirrors kanban_private.has_permission.
 */
export function doesPersonHavePermission(
  person: { id: string; role: PortalRole },
  permission: PermissionKey,
  businessId: string,
  permissionGrants: PermissionGrant[],
): boolean {
  return (
    person.role === "admin" ||
    permissionGrants.some(
      (permissionGrant) =>
        permissionGrant.businessId === businessId &&
        permissionGrant.userId === person.id &&
        permissionGrant.permission === permission,
    )
  );
}

/** Replaces every grant in one business with the given lists; grants in other businesses stay. */
export function replacePermissionGrantsForBusiness(
  permissionGrants: PermissionGrant[],
  businessId: string,
  grantsByPermission: PermissionGrantsByPermission,
): PermissionGrant[] {
  const grantsInOtherBusinesses = permissionGrants.filter((permissionGrant) => permissionGrant.businessId !== businessId);
  const grantsInThisBusiness = PERMISSION_KEYS.flatMap((permission) =>
    grantsByPermission[permission].map((userId) => ({ businessId, userId, permission })),
  );
  return [...grantsInOtherBusinesses, ...grantsInThisBusiness];
}
