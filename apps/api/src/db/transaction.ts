import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type * as schema from './schema/index.js'

type Database = NodePgDatabase<typeof schema>

export function withTransaction<T>(
  db: Database,
  callback: (tx: Database) => Promise<T>,
): Promise<T> {
  const client = (
    db as unknown as {
      session?: { client?: { constructor?: { name?: string } } }
    }
  ).session?.client
  const isPool = client?.constructor?.name?.includes('Pool') ?? false

  if (!isPool) return callback(db)
  return db.transaction((tx) => callback(tx as unknown as Database))
}
