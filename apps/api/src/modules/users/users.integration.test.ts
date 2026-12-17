import { eq } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import pino from 'pino'
import { describe, expect, it } from 'vitest'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import { createAuditRepository } from '../audit/audit.repository.js'
import { createAuditViewerService } from '../audit/audit.service.js'
import { createAuditService } from '../auth/audit.js'
import { createRbacRepository } from '../roles/rbac.repository.js'
import { createRbacService } from '../roles/roles.service.js'
import { createUsersRepository } from './users.repository.js'
import { createUsersService } from './users.service.js'

const PASSWORD = 'temporal-segura-123'
type TestDb = NodePgDatabase<typeof schema>

async function createAdmin(db: TestDb) {
  const [user] = await db
    .insert(schema.users)
    .values({ name: 'Actor', email: 'actor@example.test', isActive: true })
    .returning({ id: schema.users.id })
  if (user === undefined) throw new Error('No se creó el actor.')

  const [role] = await db
    .select({ id: schema.roles.id })
    .from(schema.roles)
    .where(eq(schema.roles.slug, 'admin'))
    .limit(1)
  if (role === undefined) throw new Error('No existe el rol admin.')

  await db.insert(schema.userRoles).values({ userId: user.id, roleId: role.id })
  return user.id
}

function createServices(db: TestDb, actorId: string) {
  const logger = pino({ level: 'silent' })
  const audit = createAuditService({ db, logger })
  const users = createUsersService({
    repository: createUsersRepository(db),
    audit,
    createAuthUser: async ({ name, email }) => {
      const [row] = await db
        .insert(schema.users)
        .values({ name, email })
        .returning({ id: schema.users.id })
      if (row === undefined) throw new Error('No se creó el usuario.')
      return { id: row.id }
    },
    requestPasswordReset: () => Promise.resolve(),
  })
  const rbac = createRbacService({ repository: createRbacRepository(db), audit })
  const auditViewer = createAuditViewerService({ repository: createAuditRepository(db) })
  const actor = { userId: actorId }
  return { users, rbac, auditViewer, actor }
}

describe('administración de usuarios y RBAC', () => {
  it('crea un usuario con contraseña temporal, roles y auditoría', async () => {
    await withRollbackTransaction(async (db) => {
      const actorId = await createAdmin(db)
      const { users, auditViewer, actor } = createServices(db, actorId)
      const [role] = await db
        .select({ id: schema.roles.id })
        .from(schema.roles)
        .where(eq(schema.roles.slug, 'admin'))
        .limit(1)

      if (role === undefined) throw new Error('No existe el rol admin.')

      const created = await users.create(
        {
          name: 'Nuevo Administrador',
          email: 'NUEVO@example.test',
          password: PASSWORD,
          roleIds: [role.id],
        },
        actor,
      )

      expect(created.user.email).toBe('nuevo@example.test')
      expect(created.user.mustChangePassword).toBe(true)
      expect(created.user.roles.map((item) => item.slug)).toContain('admin')
      expect(created.temporaryPassword).toBe(PASSWORD)

      const audit = await auditViewer.list({ page: 1, pageSize: 10 })
      expect(audit.items.some((event) => event.action === 'user.created')).toBe(true)
    })
  })

  it('rechaza un correo duplicado y la desactivación del último administrador', async () => {
    await withRollbackTransaction(async (db) => {
      const actorId = await createAdmin(db)
      const { users, actor } = createServices(db, actorId)

      await users.create(
        { name: 'Uno', email: 'uno@example.test', password: PASSWORD, roleIds: [] },
        actor,
      )

      await expect(
        users.create(
          { name: 'Dos', email: 'uno@example.test', password: PASSWORD, roleIds: [] },
          actor,
        ),
      ).rejects.toThrow('correo')

      await expect(users.deactivate(actorId, actor)).rejects.toThrow('propia cuenta')
    })
  })

  it('elimina lógicamente usuarios no administradores y conserva auditoría', async () => {
    await withRollbackTransaction(async (db) => {
      const actorId = await createAdmin(db)
      const { users, auditViewer, actor } = createServices(db, actorId)

      const created = await users.create(
        { name: 'Temporal', email: 'temporal@example.test', password: PASSWORD, roleIds: [] },
        actor,
      )
      await users.remove(created.user.id, actor)

      const list = await users.list({ page: 1, pageSize: 20 })
      expect(list.items.some((item) => item.id === created.user.id)).toBe(false)
      await expect(users.getById(created.user.id)).rejects.toThrow('usuario')

      const [row] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, created.user.id))
      expect(row).toMatchObject({
        name: 'Usuario eliminado',
        email: `eliminado-${created.user.id}@example.invalid`,
        isActive: false,
      })
      expect(row?.deletedAt).not.toBeNull()

      const audit = await auditViewer.list({ page: 1, pageSize: 50 })
      expect(audit.items.some((event) => event.action === 'user.deleted')).toBe(true)

      const reused = await users.create(
        { name: 'Reuso', email: 'temporal@example.test', password: PASSWORD, roleIds: [] },
        actor,
      )
      expect(reused.user.email).toBe('temporal@example.test')
    })
  })

  it('protege al último administrador al quitar roles', async () => {
    await withRollbackTransaction(async (db) => {
      const actorId = await createAdmin(db)
      const { users, actor } = createServices(db, actorId)

      await expect(users.assignRoles(actorId, [], actor)).rejects.toThrow('último administrador')
    })
  })

  it('gestiona roles y permisos con protecciones', async () => {
    await withRollbackTransaction(async (db) => {
      const actorId = await createAdmin(db)
      const { rbac, actor } = createServices(db, actorId)

      const role = await rbac.createRole(
        { slug: 'editor', name: 'Editor', description: 'Contenido' },
        actor,
      )
      const permission = await rbac.createPermission(
        { key: 'content:test', description: 'Permiso de prueba' },
        actor,
      )

      await rbac.assignPermissions(role.id, [permission.id], actor)
      const permissions = await rbac.listRolePermissions(role.id)
      expect(permissions.map((item) => item.key)).toContain('content:test')

      await expect(rbac.deletePermission(permission.id, actor)).rejects.toThrow('asignado')
      await rbac.assignPermissions(role.id, [], actor)
      await rbac.deletePermission(permission.id, actor)
      await rbac.deleteRole(role.id, actor)

      await expect(rbac.deletePermission(permission.id, actor)).rejects.toThrow(/No se encontró/)
    })
  })

  it('no elimina el rol admin ni el permiso global', async () => {
    await withRollbackTransaction(async (db) => {
      const actorId = await createAdmin(db)
      const { rbac, actor } = createServices(db, actorId)
      const [role] = await db
        .select({ id: schema.roles.id })
        .from(schema.roles)
        .where(eq(schema.roles.slug, 'admin'))
        .limit(1)
      const [permission] = await db
        .select({ id: schema.permissions.id })
        .from(schema.permissions)
        .where(eq(schema.permissions.key, 'system:all'))
        .limit(1)

      if (role === undefined || permission === undefined) throw new Error('Falta el catálogo.')

      await expect(rbac.deleteRole(role.id, actor)).rejects.toThrow('sistema')
      await expect(rbac.deletePermission(permission.id, actor)).rejects.toThrow('global')
    })
  })
})
