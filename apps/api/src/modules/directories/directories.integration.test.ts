import pino from 'pino'
import { describe, expect, it } from 'vitest'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import { createAuditService } from '../auth/audit.js'
import { createDirectoriesRepository } from './directories.repository.js'
import { createDirectoriesService } from './directories.service.js'

function services(db: Parameters<Parameters<typeof withRollbackTransaction>[0]>[0]) {
  const audit = createAuditService({ db, logger: pino({ level: 'silent' }) })
  return {
    directories: createDirectoriesService({
      repository: createDirectoriesRepository(db),
      audit,
    }),
  }
}

describe('directorio institucional', () => {
  it('crea, lista, actualiza, reordena, retira y restaura registros', async () => {
    await withRollbackTransaction(async (db) => {
      const [user] = await db
        .insert(schema.users)
        .values({ name: 'Editor', email: 'editor-directorio@example.test' })
        .returning({ id: schema.users.id })
      if (user === undefined) throw new Error('No se creó el usuario.')

      const { directories } = services(db)
      const actor = { userId: user.id }

      const first = await directories.create(
        {
          dependency: 'Secretaría General',
          name: 'Ana Pérez',
          address: '   ',
          phone: '5550101',
          email: 'ana@example.test',
        },
        actor,
      )
      expect(first.position).toBe(0)
      expect(first.address).toBeNull()

      const second = await directories.create(
        {
          dependency: 'Oficina de Comunicaciones',
          name: 'Luis Gómez',
          address: 'Calle 2 # 3-4',
          phone: '+57 (601) 555-0102',
          email: 'luis@example.test',
        },
        actor,
      )
      expect(second.position).toBe(1)

      await directories.reorder(
        {
          items: [
            { id: second.id, position: 0 },
            { id: first.id, position: 1 },
          ],
        },
        actor,
      )
      const publicList = await directories.listPublic({ page: 1, pageSize: 20 })
      expect(publicList.items.map((item) => item.id)).toEqual([second.id, first.id])

      const updated = await directories.update(first.id, { name: 'Ana María Pérez' }, actor)
      expect(updated.name).toBe('Ana María Pérez')

      await directories.delete(second.id, actor)
      expect((await directories.listPublic({ page: 1, pageSize: 20 })).items).toHaveLength(1)
      expect(
        (await directories.listAdmin({ page: 1, pageSize: 20, includeDeleted: true })).items,
      ).toHaveLength(2)

      await expect(
        directories.update(second.id, { name: 'No permitido' }, actor),
      ).rejects.toThrow('retirado')
      await expect(directories.restore(second.id, actor)).resolves.toMatchObject({
        deletedAt: null,
      })
    })
  })
})
