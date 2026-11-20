import { fileURLToPath } from 'node:url'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { loadEnvFile } from '../../config/env-file.js'
import { createDatabase } from '../client.js'
import { assertPostgres18 } from '../postgres-version.js'
import { seedRbacWithDrizzle } from '../seed/drizzle-rbac-store.js'
import { seedCatalogsWithDrizzle } from '../seed/seed-catalogs.js'

export default async function setup(): Promise<() => Promise<void>> {
  loadEnvFile()

  const connectionString = process.env.TEST_DATABASE_URL
  if (connectionString === undefined || connectionString.trim().length === 0) {
    throw new Error('Falta TEST_DATABASE_URL para ejecutar las pruebas de integración.')
  }

  const database = createDatabase(connectionString)

  try {
    await assertPostgres18(database.pool)
    await migrate(database.db, {
      migrationsFolder: fileURLToPath(new URL('../migrations', import.meta.url)),
    })
    await seedRbacWithDrizzle(database)
    await seedCatalogsWithDrizzle(database)
  } catch (error) {
    await database.close()
    throw error
  }

  return async () => {
    await database.close()
  }
}
