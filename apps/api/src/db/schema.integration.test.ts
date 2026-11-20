import { randomUUID } from 'node:crypto'
import { count, eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import * as schema from './schema/index.js'
import { withRollbackTransaction } from './test/helpers.js'

const EXPECTED_TABLES = [
  'accounts',
  'audit_log',
  'login_attempts',
  'permissions',
  'role_permissions',
  'roles',
  'sessions',
  'two_factor',
  'user_roles',
  'users',
  'verifications',
]

describe('esquema base', () => {
  it('crea las once tablas esperadas', async () => {
    await withRollbackTransaction(async (db) => {
      const result = await db.execute<{ table_name: string }>(
        sql`select table_name from information_schema.tables where table_schema = 'public' order by table_name`,
      )

      expect(result.rows.map((row) => row.table_name)).toEqual(EXPECTED_TABLES)
    })
  })

  it('genera identificadores UUID v7', async () => {
    await withRollbackTransaction(async (db) => {
      const [user] = await db
        .insert(schema.users)
        .values({ name: 'Usuario de prueba', email: 'uuid-v7@example.test' })
        .returning({ id: schema.users.id })

      expect(user?.id[14]).toBe('7')
    })
  })

  it('rechaza correos duplicados', async () => {
    await withRollbackTransaction(async (db) => {
      await db.insert(schema.users).values({ name: 'Primero', email: 'duplicado@example.test' })

      await expect(
        db.insert(schema.users).values({ name: 'Segundo', email: 'duplicado@example.test' }),
      ).rejects.toThrow()
    })
  })

  it('rechaza una sesión sin usuario existente', async () => {
    await withRollbackTransaction(async (db) => {
      await expect(
        db.insert(schema.sessions).values({
          token: 'token-huérfano',
          userId: randomUUID(),
          expiresAt: new Date(),
        }),
      ).rejects.toThrow()
    })
  })

  it('expone el seed global de roles y permisos', async () => {
    await withRollbackTransaction(async (db) => {
      const [roleCount] = await db.select({ value: count() }).from(schema.roles)
      const [permissionCount] = await db.select({ value: count() }).from(schema.permissions)
      const [adminRole] = await db
        .select({ id: schema.roles.id })
        .from(schema.roles)
        .where(eq(schema.roles.slug, 'admin'))

      expect(roleCount?.value).toBe(1)
      expect(permissionCount?.value).toBe(1)
      expect(adminRole).toBeDefined()
    })
  })
})
