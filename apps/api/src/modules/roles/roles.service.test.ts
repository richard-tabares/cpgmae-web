import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import type { createRbacRepository } from './rbac.repository.js'
import { createRbacService } from './roles.service.js'

const ROLE_ID = '123e4567-e89b-42d3-a456-426614174000'
const PERMISSION_ID = '223e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '323e4567-e89b-42d3-a456-426614174000' }

function roleRow(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: ROLE_ID,
    slug: 'editor',
    name: 'Editor',
    description: 'Contenido',
    isSystem: false,
    createdAt: new Date('2026-11-20T12:00:00.000Z'),
    updatedAt: new Date('2026-11-20T12:00:00.000Z'),
    ...overrides,
  }
}

function permissionRow(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: PERMISSION_ID,
    key: 'content:test',
    resource: 'content',
    action: 'test',
    description: 'Prueba',
    createdAt: new Date('2026-11-20T12:00:00.000Z'),
    updatedAt: new Date('2026-11-20T12:00:00.000Z'),
    ...overrides,
  }
}

function createRepository(overrides: Record<string, unknown> = {}) {
  return {
    listRoles: vi.fn().mockResolvedValue({ rows: [roleRow()], total: 1 }),
    findRoleById: vi.fn().mockResolvedValue(roleRow()),
    findRoleBySlug: vi.fn().mockResolvedValue(undefined),
    createRole: vi.fn().mockResolvedValue(roleRow()),
    updateRole: vi.fn().mockResolvedValue(roleRow()),
    deleteRole: vi.fn().mockResolvedValue(undefined),
    countRoleUsers: vi.fn().mockResolvedValue(0),
    listRolePermissions: vi.fn().mockResolvedValue([permissionRow()]),
    replaceRolePermissions: vi.fn().mockResolvedValue(undefined),
    listPermissions: vi.fn().mockResolvedValue({ rows: [permissionRow()], total: 1 }),
    findPermissionById: vi.fn().mockResolvedValue(permissionRow()),
    findPermissionByKey: vi.fn().mockResolvedValue(undefined),
    findPermissionsByIds: vi.fn().mockResolvedValue([{ id: PERMISSION_ID }]),
    createPermission: vi.fn().mockResolvedValue(permissionRow()),
    updatePermission: vi.fn().mockResolvedValue(permissionRow()),
    deletePermission: vi.fn().mockResolvedValue(undefined),
    countPermissionUsage: vi.fn().mockResolvedValue(0),
    ...overrides,
  }
}

function createService(repository = createRepository()) {
  const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService
  const service = createRbacService({
    repository: repository as unknown as ReturnType<typeof createRbacRepository>,
    audit,
  })
  return { service, repository, audit }
}

describe('servicio RBAC', () => {
  it('lista roles y permisos con paginación', async () => {
    const { service } = createService()
    const roles = await service.listRoles({ page: 1, pageSize: 20 })
    const permissions = await service.listPermissions({ page: 1, pageSize: 20 })

    expect(roles.items[0]?.slug).toBe('editor')
    expect(permissions.items[0]?.key).toBe('content:test')
  })

  it('crea un rol y rechaza un slug duplicado', async () => {
    const { service, audit } = createService()

    const role = await service.createRole({ slug: 'editor', name: 'Editor' }, actor)
    expect(role.id).toBe(ROLE_ID)
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'rbac.role_created' }),
    )

    const duplicate = createService(
      createRepository({ findRoleBySlug: vi.fn().mockResolvedValue(roleRow()) }),
    ).service
    await expect(duplicate.createRole({ slug: 'editor', name: 'Editor' }, actor)).rejects.toThrow(
      'slug',
    )
  })

  it('protege los roles del sistema y con usuarios', async () => {
    const system = createService(
      createRepository({ findRoleById: vi.fn().mockResolvedValue(roleRow({ isSystem: true })) }),
    ).service
    await expect(system.deleteRole(ROLE_ID, actor)).rejects.toThrow('sistema')

    const assigned = createService(
      createRepository({ countRoleUsers: vi.fn().mockResolvedValue(1) }),
    ).service
    await expect(assigned.deleteRole(ROLE_ID, actor)).rejects.toThrow('usuarios')
  })

  it('asigna permisos y valida los identificadores', async () => {
    const { service, repository } = createService()
    await service.assignPermissions(ROLE_ID, [PERMISSION_ID], actor)
    expect(repository.replaceRolePermissions).toHaveBeenCalledWith(ROLE_ID, [PERMISSION_ID])

    const invalid = createService(
      createRepository({ findPermissionsByIds: vi.fn().mockResolvedValue([]) }),
    ).service
    await expect(invalid.assignPermissions(ROLE_ID, [PERMISSION_ID], actor)).rejects.toThrow(
      'permisos',
    )
  })

  it('protege el permiso global y los permisos asignados', async () => {
    const global = createService(
      createRepository({
        findPermissionById: vi.fn().mockResolvedValue(permissionRow({ key: 'system:all' })),
      }),
    ).service
    await expect(global.deletePermission(PERMISSION_ID, actor)).rejects.toThrow('global')

    const assigned = createService(
      createRepository({ countPermissionUsage: vi.fn().mockResolvedValue(1) }),
    ).service
    await expect(assigned.deletePermission(PERMISSION_ID, actor)).rejects.toThrow('asignado')
  })

  it('crea permisos y valida la clave', async () => {
    const { service } = createService()
    const permission = await service.createPermission(
      { key: 'content:test', description: 'Prueba' },
      actor,
    )
    expect(permission.key).toBe('content:test')

    const duplicate = createService(
      createRepository({ findPermissionByKey: vi.fn().mockResolvedValue(permissionRow()) }),
    ).service
    await expect(duplicate.createPermission({ key: 'content:test' }, actor)).rejects.toThrow(
      'clave',
    )
  })

  it('actualiza y elimina un rol válido', async () => {
    const { service, repository, audit } = createService()

    const updated = await service.updateRole(ROLE_ID, { name: 'Editor 2' }, actor)
    expect(updated.id).toBe(ROLE_ID)
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'rbac.role_updated' }),
    )

    await service.deleteRole(ROLE_ID, actor)
    expect(repository.deleteRole).toHaveBeenCalledWith(ROLE_ID)
  })

  it('rechaza actualizar o eliminar roles inexistentes', async () => {
    const missing = createService(
      createRepository({ findRoleById: vi.fn().mockResolvedValue(undefined) }),
    ).service
    await expect(missing.updateRole(ROLE_ID, { name: 'X' }, actor)).rejects.toThrow('rol')
    await expect(missing.deleteRole(ROLE_ID, actor)).rejects.toThrow('rol')
    await expect(missing.listRolePermissions(ROLE_ID)).rejects.toThrow('rol')
  })

  it('lista los permisos de un rol', async () => {
    const { service } = createService()
    const permissions = await service.listRolePermissions(ROLE_ID)
    expect(permissions[0]?.key).toBe('content:test')
  })

  it('actualiza permisos y protege el permiso global', async () => {
    const { service } = createService()
    const updated = await service.updatePermission(PERMISSION_ID, { description: 'Nueva' }, actor)
    expect(updated.id).toBe(PERMISSION_ID)

    const global = createService(
      createRepository({
        findPermissionById: vi.fn().mockResolvedValue(permissionRow({ key: 'system:all' })),
      }),
    ).service
    await expect(
      global.updatePermission(PERMISSION_ID, { description: null }, actor),
    ).rejects.toThrow('global')
  })

  it('elimina un permiso sin uso y rechaza uno inexistente', async () => {
    const { service } = createService()
    await service.deletePermission(PERMISSION_ID, actor)

    const missing = createService(
      createRepository({ findPermissionById: vi.fn().mockResolvedValue(undefined) }),
    ).service
    await expect(missing.updatePermission(PERMISSION_ID, {}, actor)).rejects.toThrow('permiso')
    await expect(missing.deletePermission(PERMISSION_ID, actor)).rejects.toThrow('permiso')
  })

  it('rechaza recursos inexistentes', async () => {
    const missing = createService(
      createRepository({ findRoleById: vi.fn().mockResolvedValue(undefined) }),
    ).service
    await expect(missing.getRole(ROLE_ID)).rejects.toThrow('rol')

    const missingPermission = createService(
      createRepository({ findPermissionById: vi.fn().mockResolvedValue(undefined) }),
    ).service
    await expect(missingPermission.getPermission(PERMISSION_ID)).rejects.toThrow('permiso')
  })
})
