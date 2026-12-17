import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import { createUsersService } from './users.service.js'

const USER_ID = '123e4567-e89b-42d3-a456-426614174000'
const ROLE_ID = '223e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '323e4567-e89b-42d3-a456-426614174000' }

function userRow(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: USER_ID,
    name: 'Administrador',
    email: 'admin@example.test',
    emailVerified: true,
    image: null,
    twoFactorEnabled: true,
    mustChangePassword: false,
    isActive: true,
    deletedAt: null,
    createdAt: new Date('2026-11-20T12:00:00.000Z'),
    updatedAt: new Date('2026-11-20T12:00:00.000Z'),
    ...overrides,
  }
}

function roleLink(slug = 'admin') {
  return { userId: USER_ID, roleId: ROLE_ID, slug, name: slug }
}

function createRepository(overrides: Record<string, unknown> = {}) {
  return {
    list: vi.fn().mockResolvedValue({ rows: [userRow()], total: 1, links: [roleLink()] }),
    findById: vi.fn().mockResolvedValue(userRow()),
    findByEmail: vi.fn().mockResolvedValue(undefined),
    update: vi.fn().mockResolvedValue(userRow()),
    deleteSessions: vi.fn().mockResolvedValue(undefined),
    softDelete: vi.fn().mockResolvedValue(userRow({ deletedAt: new Date() })),
    findRoleIds: vi.fn().mockResolvedValue([{ id: ROLE_ID, slug: 'admin' }]),
    replaceRoles: vi.fn().mockResolvedValue(undefined),
    roleLinks: vi.fn().mockResolvedValue([roleLink()]),
    countActiveAdmins: vi.fn().mockResolvedValue(2),
    ...overrides,
  }
}

function createService(repository = createRepository()) {
  const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService
  const createAuthUser = vi.fn().mockResolvedValue({ id: USER_ID })
  const requestPasswordReset = vi.fn().mockResolvedValue(undefined)
  const service = createUsersService({
    repository,
    audit,
    createAuthUser,
    requestPasswordReset,
  })
  return { service, repository, audit, createAuthUser, requestPasswordReset }
}

describe('servicio de usuarios', () => {
  it('lista usuarios con roles y paginación', async () => {
    const { service } = createService()
    const result = await service.list({ page: 1, pageSize: 20 })

    expect(result.items[0]?.roles[0]?.slug).toBe('admin')
    expect(result.meta.total).toBe(1)
  })

  it('crea un usuario normalizando el correo y auditando', async () => {
    const { service, repository, audit, createAuthUser } = createService()

    const result = await service.create(
      { name: 'Nuevo', email: 'NUEVO@Example.Test', password: 'temporal-12345', roleIds: [] },
      actor,
    )

    expect(createAuthUser).toHaveBeenCalledWith({
      name: 'Nuevo',
      email: 'nuevo@example.test',
      password: 'temporal-12345',
    })
    expect(repository.update).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ mustChangePassword: true, emailVerified: true }),
    )
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'user.created' }))
    expect(result.user.id).toBe(USER_ID)
  })

  it('rechaza un correo duplicado', async () => {
    const repository = createRepository({ findByEmail: vi.fn().mockResolvedValue({ id: USER_ID }) })
    const { service } = createService(repository)

    await expect(
      service.create(
        { name: 'Nuevo', email: 'admin@example.test', password: 'temporal-12345', roleIds: [] },
        actor,
      ),
    ).rejects.toThrow('correo')
  })

  it('impide desactivar la propia cuenta y al último administrador', async () => {
    const { service } = createService()

    await expect(service.deactivate(actor.userId, actor)).rejects.toThrow('propia cuenta')

    const repository = createRepository({ countActiveAdmins: vi.fn().mockResolvedValue(1) })
    const lastAdmin = createService(repository).service
    await expect(lastAdmin.deactivate(USER_ID, actor)).rejects.toThrow('último administrador')
  })

  it('impide quitar el rol al último administrador', async () => {
    const repository = createRepository({ countActiveAdmins: vi.fn().mockResolvedValue(1) })
    const { service } = createService(repository)

    await expect(service.assignRoles(USER_ID, [], actor)).rejects.toThrow('último administrador')
  })

  it('reactiva usuarios y solicita restablecimiento de contraseña', async () => {
    const { service, requestPasswordReset, audit } = createService()

    const user = await service.reactivate(USER_ID, actor)
    expect(user.isActive).toBe(true)

    await service.requestPasswordReset(USER_ID, actor)
    expect(requestPasswordReset).toHaveBeenCalledWith('admin@example.test')
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'user.password_reset_requested' }),
    )
  })

  it('actualiza nombre y desactiva con revocación de sesiones', async () => {
    const { service, repository, audit } = createService()

    const user = await service.update(USER_ID, { name: 'Renombrado', isActive: false }, actor)
    expect(user.id).toBe(USER_ID)
    expect(repository.deleteSessions).toHaveBeenCalledWith(USER_ID)
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'user.updated' }))
  })

  it('rechaza actualizar o desactivar usuarios inexistentes y auto-desactivarse', async () => {
    const missing = createService(
      createRepository({ findById: vi.fn().mockResolvedValue(undefined) }),
    ).service
    await expect(missing.update(USER_ID, { name: 'X' }, actor)).rejects.toThrow('usuario')
    await expect(missing.deactivate(USER_ID, actor)).rejects.toThrow('usuario')
    await expect(missing.requestPasswordReset(USER_ID, actor)).rejects.toThrow('usuario')

    const { service } = createService()
    await expect(service.update(USER_ID, { isActive: false }, { userId: USER_ID })).rejects.toThrow(
      'propia cuenta',
    )
  })

  it('desactiva y asigna roles a un administrador cuando hay otro activo', async () => {
    const { service, repository } = createService()

    const user = await service.assignRoles(USER_ID, [ROLE_ID], actor)
    expect(user.id).toBe(USER_ID)
    expect(repository.replaceRoles).toHaveBeenCalledWith(USER_ID, [ROLE_ID], actor.userId)

    await service.deactivate(USER_ID, actor)
    expect(repository.update).toHaveBeenCalledWith(USER_ID, { isActive: false })
  })

  it('crea un usuario con roles existentes', async () => {
    const { service, repository } = createService()

    await service.create(
      {
        name: 'Con Rol',
        email: 'con-rol@example.test',
        password: 'temporal-12345',
        roleIds: [ROLE_ID],
      },
      actor,
    )

    expect(repository.findRoleIds).toHaveBeenCalledWith([ROLE_ID])
    expect(repository.replaceRoles).toHaveBeenCalled()
  })

  it('rechaza reactivar un usuario inexistente', async () => {
    const { service } = createService(
      createRepository({ update: vi.fn().mockResolvedValue(undefined) }),
    )

    await expect(service.reactivate(USER_ID, actor)).rejects.toThrow('usuario')
  })

  it('rechaza roles inexistentes', async () => {
    const repository = createRepository({ findRoleIds: vi.fn().mockResolvedValue([]) })
    const { service } = createService(repository)

    await expect(service.assignRoles(USER_ID, [ROLE_ID], actor)).rejects.toThrow('roles')
  })

  it('rechaza usuarios inexistentes', async () => {
    const repository = createRepository({ findById: vi.fn().mockResolvedValue(undefined) })
    const { service } = createService(repository)

    await expect(service.getById(USER_ID)).rejects.toThrow('usuario')
  })

  it('elimina lógicamente a un usuario no administrador y audita', async () => {
    const repository = createRepository({
      roleLinks: vi.fn().mockResolvedValue([roleLink('editor')]),
    })
    const { service, audit } = createService(repository)

    await expect(service.remove(USER_ID, actor)).resolves.toBeUndefined()
    expect(repository.softDelete).toHaveBeenCalledWith(USER_ID)
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'user.deleted', entityId: USER_ID }),
    )
  })

  it('impide eliminar administradores, la propia cuenta y usuarios ya eliminados', async () => {
    const adminRepository = createRepository()
    const { service } = createService(adminRepository)
    await expect(service.remove(USER_ID, actor)).rejects.toThrow('administrador')

    const selfRepository = createRepository({
      roleLinks: vi.fn().mockResolvedValue([roleLink('editor')]),
    })
    const selfService = createService(selfRepository).service
    await expect(selfService.remove(actor.userId, actor)).rejects.toThrow('propia cuenta')

    const deletedRepository = createRepository({
      findById: vi.fn().mockResolvedValue(userRow({ deletedAt: new Date() })),
    })
    const deletedService = createService(deletedRepository).service
    await expect(deletedService.remove(USER_ID, actor)).rejects.toThrow('usuario')
    expect(adminRepository.softDelete).not.toHaveBeenCalled()
  })
})
