import {
  assertDockerAvailable,
  compose,
  composeFailure,
  fail,
  loadConfig,
  log,
  runMain,
} from './lib.mjs'

await runMain(async () => {
  const config = loadConfig()
  assertDockerAvailable()

  const result = compose(['stop', 'db'])
  if (result.error || result.status !== 0) {
    fail(composeFailure(result, 'detener el servicio', config.port))
  }

  log('Servicio detenido. Los datos se conservan en el volumen cpgmae-dev_pgdata.')
})
