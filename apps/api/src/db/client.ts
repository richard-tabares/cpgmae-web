import { drizzle } from 'drizzle-orm/node-postgres'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import type { Logger } from 'pino'
import * as schema from './schema/index.js'

export type Database = {
  db: NodePgDatabase<typeof schema>
  pool: Pool
  checkHealth: () => Promise<{ latencyMs: number }>
  close: () => Promise<void>
}

export type CreateDatabaseOptions = {
  logger?: Logger
  poolFactory?: (connectionString: string) => Pool
}

export function createDatabase(
  connectionString: string,
  options: CreateDatabaseOptions = {},
): Database {
  const pool =
    options.poolFactory?.(connectionString) ??
    new Pool({
      connectionString,
      max: 10,
      connectionTimeoutMillis: 2_000,
      idleTimeoutMillis: 30_000,
      application_name: 'cpgmae-api',
    })

  pool.on('error', (error) => {
    options.logger?.error({ err: error }, 'database_pool_error')
  })

  const db = drizzle(pool, { schema })

  return {
    db,
    pool,
    checkHealth: async () => {
      const startedAt = performance.now()
      await pool.query('select 1')
      return { latencyMs: Math.max(0, Math.round(performance.now() - startedAt)) }
    },
    close: async () => {
      await pool.end()
    },
  }
}
