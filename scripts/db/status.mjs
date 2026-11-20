import {
  assertDockerAvailable,
  containerId,
  containerState,
  loadConfig,
  log,
  maskUrl,
  runMain,
} from './lib.mjs'

const STATE_LABELS = {
  healthy: 'saludable',
  starting: 'iniciando',
  unhealthy: 'no saludable',
  running: 'activo',
  exited: 'detenido',
  created: 'detenido',
  paused: 'detenido',
  dead: 'no saludable',
}

await runMain(async () => {
  const config = loadConfig()
  assertDockerAvailable()

  const id = containerId()
  if (id === null) {
    log('Servicio db: no creado. Ejecuta `pnpm db:up` para iniciarlo.')
    return
  }

  const state = containerState(id)
  log(`Contenedor: ${id.slice(0, 12)}`)
  log(`Estado: ${STATE_LABELS[state] ?? state}`)
  log(`Puerto: ${config.port} (solo localhost)`)
  log(`Base de desarrollo: ${maskUrl(config.env.DATABASE_URL)}`)
  log(`Base de pruebas: ${maskUrl(config.env.TEST_DATABASE_URL)}`)
})
