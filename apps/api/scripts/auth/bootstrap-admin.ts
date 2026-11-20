import { loadEnvFile } from '../../src/config/env-file.js'
import { loadEnv } from '../../src/config/env.js'
import { createDatabase } from '../../src/db/client.js'
import { createLogger } from '../../src/lib/logger.js'
import { createAuditService } from '../../src/modules/auth/audit.js'
import { createAuth } from '../../src/modules/auth/auth.js'
import { bootstrapAdmin } from '../../src/modules/auth/bootstrap-admin.js'

async function main(): Promise<void> {
  loadEnvFile()
  const env = loadEnv()
  const logger = createLogger(env)
  const database = createDatabase(env.DATABASE_URL, { logger })

  try {
    const email = process.env.BOOTSTRAP_ADMIN_EMAIL
    const name = process.env.BOOTSTRAP_ADMIN_NAME
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD

    if (email === undefined || email.trim().length === 0) {
      throw new Error('Falta BOOTSTRAP_ADMIN_EMAIL.')
    }

    if (name === undefined || name.trim().length === 0) {
      throw new Error('Falta BOOTSTRAP_ADMIN_NAME.')
    }

    const auth = createAuth(env, database.db, logger, { allowSignUp: true })
    const audit = createAuditService({ db: database.db, logger })

    const result = await bootstrapAdmin(
      { email, name, password },
      { auth, db: database.db, audit, logger },
    )

    console.log(
      result.created
        ? `Administrador creado: ${email}.`
        : `Administrador existente: ${email}. Rol ${result.roleAssigned ? 'asignado' : 'ya presente'}.`,
    )
  } finally {
    await database.close()
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'No se pudo crear el administrador.')
  process.exit(1)
})
