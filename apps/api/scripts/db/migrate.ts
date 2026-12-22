import { fileURLToPath } from 'node:url'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { loadEnvFile } from '../../src/config/env-file.js'
import { createDatabase } from '../../src/db/client.js'
import { assertPostgres18 } from '../../src/db/postgres-version.js'
import { resolveDatabaseUrl } from './database-url.js'

const test = process.argv.includes('--test')

async function main(): Promise<void> {
  loadEnvFile()
  const database = createDatabase(resolveDatabaseUrl(test))

  try {
    await assertPostgres18(database.pool)
    await migrate(database.db, {
      migrationsFolder: fileURLToPath(new URL('../../src/db/migrations', import.meta.url)),
    })
    const target = test
      ? 'cpgmae_test'
      : process.env.NODE_ENV === 'production'
        ? 'la base de datos de producción'
        : 'cpgmae_dev'
    console.log(`Migraciones aplicadas en ${target}.`)
  } finally {
    await database.close()
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'No se pudieron aplicar las migraciones.')
  process.exit(1)
})
