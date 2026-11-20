import { defineConfig } from 'drizzle-kit'
import { loadEnv } from './src/config/env.js'
import { loadEnvFile } from './src/config/env-file.js'

loadEnvFile()
const env = loadEnv()

export default defineConfig({
  schema: './src/db/schema/index.ts',
  out: './src/db/migrations',
  dialect: 'postgresql',
  dbCredentials: { url: env.DATABASE_URL },
  strict: true,
  verbose: true,
})
