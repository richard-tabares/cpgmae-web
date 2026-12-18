import { like, sql, type SQL } from 'drizzle-orm'
import type { AnyPgColumn } from 'drizzle-orm/pg-core'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { radicadoPrefix } from '../../core/pqrsd/radicado.js'
import * as schema from '../../db/schema/index.js'

type SequenceExecutor = Pick<NodePgDatabase<typeof schema>, 'select' | 'insert'>

export function maxRadicadoSequence(radicadoColumn: AnyPgColumn, year: number): SQL<number> {
  const prefix = radicadoPrefix(year)
  const suffix = sql`substr(${radicadoColumn}, ${prefix.length + 1})`
  return sql<number>`coalesce(max(case when ${suffix} ~ '^[0-9]+$' then ${suffix}::int end), 0)`
}

export async function reconcilePqrsdSequence(
  executor: SequenceExecutor,
  year: number,
  minimum = 1,
): Promise<number> {
  const prefix = radicadoPrefix(year)
  const [highestExisting] = await executor
    .select({ maxSequence: maxRadicadoSequence(schema.pqrsdRequests.radicado, year) })
    .from(schema.pqrsdRequests)
    .where(like(schema.pqrsdRequests.radicado, `${prefix}%`))
  const reconciled = Math.max(minimum, Number(highestExisting?.maxSequence ?? 0))

  await executor
    .insert(schema.pqrsdSequences)
    .values({ year, lastValue: reconciled })
    .onConflictDoUpdate({
      target: schema.pqrsdSequences.year,
      set: {
        lastValue: sql`greatest(${schema.pqrsdSequences.lastValue}, ${reconciled})`,
        updatedAt: new Date(),
      },
    })

  return reconciled
}
