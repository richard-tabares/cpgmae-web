import { assertDockerAvailable, ensureEnvFile, loadConfig, runMain, startDatabase } from './lib.mjs'

await runMain(async () => {
  ensureEnvFile()
  const config = loadConfig()
  assertDockerAvailable()
  await startDatabase(config)
})
