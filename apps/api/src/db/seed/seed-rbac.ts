import {
  BASE_PERMISSIONS,
  ROLE_PERMISSIONS,
  SYSTEM_ROLES,
  type BasePermission,
  type SystemRole,
} from './rbac-catalog.js'

export type RbacSeedStore = {
  upsertRole: (role: SystemRole) => Promise<string>
  upsertPermission: (permission: BasePermission) => Promise<string>
  deleteSystemRolesExcept: (roleSlugs: readonly string[]) => Promise<void>
  deleteUnusedPermissionsExcept: (permissionKeys: readonly string[]) => Promise<void>
  replaceSystemRolePermissions: (
    roleSlug: string,
    permissionKeys: readonly string[],
  ) => Promise<void>
}

export type SeedResult = {
  roles: number
  permissions: number
  assignments: number
}

export async function seedRbac(store: RbacSeedStore): Promise<SeedResult> {
  for (const role of SYSTEM_ROLES) {
    await store.upsertRole(role)
  }

  for (const permission of BASE_PERMISSIONS) {
    await store.upsertPermission(permission)
  }

  await store.deleteSystemRolesExcept(SYSTEM_ROLES.map((role) => role.slug))
  await store.deleteUnusedPermissionsExcept(BASE_PERMISSIONS.map((permission) => permission.key))

  let assignments = 0

  for (const role of SYSTEM_ROLES) {
    const permissionKeys = ROLE_PERMISSIONS[role.slug]
    await store.replaceSystemRolePermissions(role.slug, permissionKeys)
    assignments += permissionKeys.length
  }

  return {
    roles: SYSTEM_ROLES.length,
    permissions: BASE_PERMISSIONS.length,
    assignments,
  }
}
