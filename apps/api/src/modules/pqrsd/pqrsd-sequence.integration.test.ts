import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { radicadoYear } from '../../core/pqrsd/radicado.js'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import { reconcilePqrsdSequence } from './pqrsd-sequence.js'

describe('secuencia PQRSD', () => {
  it('se reconcilia con los radicados existentes y nunca retrocede', async () => {
    await withRollbackTransaction(async (db) => {
      const year = radicadoYear(new Date())
      const prefix = `PQRSD-${year}-`

      await db.insert(schema.pqrsdRequests).values({
        radicado: `${prefix}000900`,
        consultCode: 'SEQUENCE00000001',
        type: 'peticion',
        subject: 'Radicado existente',
        body: 'Radicado que obliga a reconciliar la secuencia anual.',
        dueAt: new Date(),
      })
      await db
        .insert(schema.pqrsdSequences)
        .values({ year, lastValue: 1 })
        .onConflictDoUpdate({
          target: schema.pqrsdSequences.year,
          set: { lastValue: 1 },
        })

      await expect(reconcilePqrsdSequence(db, year, 1)).resolves.toBe(900)

      const [reconciled] = await db
        .select({ lastValue: schema.pqrsdSequences.lastValue })
        .from(schema.pqrsdSequences)
        .where(eq(schema.pqrsdSequences.year, year))
      expect(reconciled?.lastValue).toBe(900)

      await db
        .update(schema.pqrsdSequences)
        .set({ lastValue: 950 })
        .where(eq(schema.pqrsdSequences.year, year))

      await expect(reconcilePqrsdSequence(db, year, 1)).resolves.toBe(900)
      const [preserved] = await db
        .select({ lastValue: schema.pqrsdSequences.lastValue })
        .from(schema.pqrsdSequences)
        .where(eq(schema.pqrsdSequences.year, year))
      expect(preserved?.lastValue).toBe(950)
    })
  })
})
