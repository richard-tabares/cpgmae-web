import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import * as schema from './schema/index.js'
import { withRollbackTransaction } from './test/helpers.js'

const OLD_DATE = new Date('2020-01-01T00:00:00.000Z')

describe('triggers de integridad', () => {
  it('actualiza updated_at al modificar una fila', async () => {
    await withRollbackTransaction(async (db) => {
      const [user] = await db
        .insert(schema.users)
        .values({
          name: 'Nombre original',
          email: 'updated-at@example.test',
          createdAt: OLD_DATE,
          updatedAt: OLD_DATE,
        })
        .returning({ id: schema.users.id })

      await db
        .update(schema.users)
        .set({ name: 'Nombre actualizado' })
        .where(eq(schema.users.id, user?.id ?? ''))

      const [updated] = await db
        .select({ updatedAt: schema.users.updatedAt })
        .from(schema.users)
        .where(eq(schema.users.id, user?.id ?? ''))

      expect(updated?.updatedAt.getTime()).toBeGreaterThan(OLD_DATE.getTime())
    })
  })

  it('rechaza actualizar audit_log', async () => {
    await withRollbackTransaction(async (db) => {
      const [entry] = await db
        .insert(schema.auditLog)
        .values({ action: 'test', entityType: 'test' })
        .returning({ id: schema.auditLog.id })

      const updateError = await db
        .update(schema.auditLog)
        .set({ action: 'otra' })
        .where(eq(schema.auditLog.id, entry?.id ?? ''))
        .catch((error: unknown) => error)

      expect((updateError as { cause?: Error }).cause?.message).toMatch(/inmutable/)
    })
  })

  it('rechaza eliminar audit_log', async () => {
    await withRollbackTransaction(async (db) => {
      const [entry] = await db
        .insert(schema.auditLog)
        .values({ action: 'test', entityType: 'test' })
        .returning({ id: schema.auditLog.id })

      const deleteError = await db
        .delete(schema.auditLog)
        .where(eq(schema.auditLog.id, entry?.id ?? ''))
        .catch((error: unknown) => error)

      expect((deleteError as { cause?: Error }).cause?.message).toMatch(/inmutable/)
    })
  })

  it('impide eliminar un rol asignado', async () => {
    await withRollbackTransaction(async (db) => {
      const [user] = await db
        .insert(schema.users)
        .values({ name: 'Usuario con rol', email: 'rol-asignado@example.test' })
        .returning({ id: schema.users.id })
      const [role] = await db
        .select({ id: schema.roles.id })
        .from(schema.roles)
        .where(eq(schema.roles.slug, 'admin'))

      if (user === undefined || role === undefined) throw new Error('Faltan datos de prueba')

      await db.insert(schema.userRoles).values({ userId: user.id, roleId: role.id })

      await expect(db.delete(schema.roles).where(eq(schema.roles.id, role.id))).rejects.toThrow()
    })
  })

  it('impide eliminar un usuario con auditoría', async () => {
    await withRollbackTransaction(async (db) => {
      const [user] = await db
        .insert(schema.users)
        .values({ name: 'Usuario auditado', email: 'auditado@example.test' })
        .returning({ id: schema.users.id })

      if (user === undefined) throw new Error('Falta el usuario de prueba')

      await db.insert(schema.auditLog).values({
        actorUserId: user.id,
        action: 'test',
        entityType: 'users',
        entityId: user.id,
      })

      await expect(db.delete(schema.users).where(eq(schema.users.id, user.id))).rejects.toThrow()
    })
  })
})
