import { loadEnvFile } from '../../src/config/env-file.js'
import { createDatabase } from '../../src/db/client.js'
import { seedRbacWithDrizzle } from '../../src/db/seed/drizzle-rbac-store.js'
import { assertPostgres18 } from '../../src/db/postgres-version.js'
import { resolveDatabaseUrl } from './database-url.js'

const test = process.argv.includes('--test')

async function main(): Promise<void> {
  loadEnvFile()
  const database = createDatabase(resolveDatabaseUrl(test))

  try {
    await assertPostgres18(database.pool)
    const result = await seedRbacWithDrizzle(database)
    console.log(
      `Seed aplicado en ${test ? 'cpgmae_test' : 'cpgmae_dev'}: ${result.roles} roles, ${result.permissions} permisos y ${result.assignments} asignaciones.`,
    )
  } finally {
    await database.close()
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'No se pudo aplicar el seed.')
  process.exit(1)
})
