import {
  assertDockerAvailable,
  compose,
  composeFailure,
  confirmReset,
  fail,
  loadConfig,
  log,
  runMain,
  startDatabase,
} from './lib.mjs'

await runMain(async () => {
  const config = loadConfig()
  assertDockerAvailable()

  const confirmed = process.argv.includes('--yes') || (await confirmReset())
  if (!confirmed) {
    log('Reinicio cancelado. No se eliminaron datos.')
    return
  }

  const result = compose(['down', '--volumes', '--remove-orphans'])
  if (result.error || result.status !== 0) {
    fail(composeFailure(result, 'eliminar el volumen local', config.port))
  }

  log('Volumen eliminado. Recreando el entorno local...')
  await startDatabase(config)
})
