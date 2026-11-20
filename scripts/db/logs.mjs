import { assertDockerAvailable, compose, fail, loadConfig, runMain } from './lib.mjs'

await runMain(async () => {
  loadConfig()
  assertDockerAvailable()

  const result = compose(['logs', '--follow', 'db'], { stdio: 'inherit' })

  if (result.error) {
    fail(
      'Docker no está disponible. Inicia Docker Desktop o el daemon de Docker y vuelve a intentar.',
    )
  }

  if (result.status !== null && result.status !== 0) {
    process.exitCode = result.status
  }
})
