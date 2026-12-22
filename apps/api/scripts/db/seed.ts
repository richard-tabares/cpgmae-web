import { loadEnvFile } from '../../src/config/env-file.js'
import { createDatabase } from '../../src/db/client.js'
import { seedRbacWithDrizzle } from '../../src/db/seed/drizzle-rbac-store.js'
import { seedCatalogsWithDrizzle } from '../../src/db/seed/seed-catalogs.js'
import { seedFixturesWithDrizzle } from '../../src/db/seed/seed-fixtures.js'
import { seedNavigationWithDrizzle } from '../../src/db/seed/seed-navigation.js'
import { assertPostgres18 } from '../../src/db/postgres-version.js'
import { resolveDatabaseUrl } from './database-url.js'

const test = process.argv.includes('--test')
const fixtures = process.argv.includes('--fixtures')

async function main(): Promise<void> {
  loadEnvFile()

  if (fixtures && process.env.NODE_ENV === 'production') {
    throw new Error('Los fixtures de desarrollo no se siembran en producción.')
  }

  const database = createDatabase(resolveDatabaseUrl(test))

  try {
    await assertPostgres18(database.pool)
    const rbac = await seedRbacWithDrizzle(database)
    const catalogs = await seedCatalogsWithDrizzle(database)
    const navigation = test || fixtures ? null : await seedNavigationWithDrizzle(database)
    const fixtureResult = fixtures ? await seedFixturesWithDrizzle(database) : null

    const target = test
      ? 'cpgmae_test'
      : process.env.NODE_ENV === 'production'
        ? 'la base de datos de producción'
        : 'cpgmae_dev'
    const navigationSummary =
      navigation === null ? '' : `, ${navigation.menus} menús y ${navigation.items} ítems de menú`
    const fixturesSummary =
      fixtureResult === null ? '' : `, ${fixtureResult.rows} filas de fixtures`
    console.log(
      `Seed aplicado en ${target}: ${rbac.roles} roles, ${rbac.permissions} permisos, ${rbac.assignments} asignaciones, ${catalogs.transparencySections} secciones de Transparencia y ${catalogs.settings} configuraciones${navigationSummary}${fixturesSummary}.`,
    )
  } finally {
    await database.close()
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'No se pudo aplicar el seed.')
  process.exit(1)
})
