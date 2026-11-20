import { loadEnvFile } from '../../src/config/env-file.js'
import { ensureUploadDir, loadUploadDir } from '../../src/storage/upload-dir.js'

async function main(): Promise<void> {
  const envFile = loadEnvFile()
  const uploadDir = loadUploadDir()
  const absolute = await ensureUploadDir(uploadDir)

  console.log(`[storage] UPLOAD_DIR listo en ${absolute}`)

  if (envFile !== undefined) {
    console.log(`[storage] Variables cargadas desde ${envFile}`)
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'No se pudo inicializar UPLOAD_DIR.')
  process.exit(1)
})
