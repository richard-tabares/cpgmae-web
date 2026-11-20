import { spawnSync } from 'node:child_process'
import { constants, copyFileSync, existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'

const scriptDirectory = dirname(fileURLToPath(import.meta.url))

export const ROOT_DIR = resolve(scriptDirectory, '..', '..')
export const COMPOSE_FILE = resolve(ROOT_DIR, 'docker-compose.dev.yml')
export const ENV_FILE = resolve(ROOT_DIR, '.env')
export const ENV_EXAMPLE_FILE = resolve(ROOT_DIR, '.env.example')
export const SERVICE = 'db'
export const MIN_COMPOSE_VERSION = '2.20.0'
export const DEFAULT_HEALTH_TIMEOUT_MS = 60_000

const REQUIRED_VARIABLES = [
  'POSTGRES_USER',
  'POSTGRES_PASSWORD',
  'POSTGRES_DB',
  'POSTGRES_PORT',
  'DATABASE_URL',
  'TEST_DATABASE_URL',
]
const DEVELOPMENT_DB = 'cpgmae_dev'
const TEST_DB = 'cpgmae_test'

export function log(message) {
  console.log(`[db] ${message}`)
}

export function fail(message) {
  throw new Error(message)
}

export function ensureEnvFile() {
  if (existsSync(ENV_FILE)) {
    return false
  }

  if (!existsSync(ENV_EXAMPLE_FILE)) {
    fail('No existe .env ni .env.example. Restaura la plantilla del repositorio.')
  }

  copyFileSync(ENV_EXAMPLE_FILE, ENV_FILE, constants.COPYFILE_EXCL)
  log('Se creó .env a partir de .env.example.')
  return true
}

export function requireEnvFile() {
  if (!existsSync(ENV_FILE)) {
    fail('No existe .env. Ejecuta `pnpm db:up` para crearlo desde .env.example.')
  }
}

export function readEnv() {
  requireEnvFile()
  return parseEnv(readFileSync(ENV_FILE, 'utf8'))
}

export function loadConfig() {
  const env = readEnv()

  for (const name of REQUIRED_VARIABLES) {
    if (!env[name] || env[name].trim() === '') {
      fail(`Falta la variable ${name} en .env.`)
    }
  }

  if (env.POSTGRES_DB !== DEVELOPMENT_DB) {
    fail(`POSTGRES_DB debe ser ${DEVELOPMENT_DB} para el entorno local.`)
  }

  const port = Number(env.POSTGRES_PORT)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    fail('POSTGRES_PORT debe ser un entero entre 1 y 65535.')
  }

  validateDatabaseUrl(env.DATABASE_URL, env, 'DATABASE_URL', DEVELOPMENT_DB)
  validateDatabaseUrl(env.TEST_DATABASE_URL, env, 'TEST_DATABASE_URL', TEST_DB)

  if (env.DATABASE_URL === env.TEST_DATABASE_URL) {
    fail('DATABASE_URL y TEST_DATABASE_URL deben apuntar a bases distintas.')
  }

  const timeoutMs =
    env.DB_HEALTH_TIMEOUT_MS === undefined || env.DB_HEALTH_TIMEOUT_MS.trim() === ''
      ? DEFAULT_HEALTH_TIMEOUT_MS
      : Number(env.DB_HEALTH_TIMEOUT_MS)

  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
    fail('DB_HEALTH_TIMEOUT_MS debe ser un entero positivo en milisegundos.')
  }

  return { env, port, timeoutMs }
}

function validateDatabaseUrl(value, env, name, expectedDatabase) {
  let url

  try {
    url = new URL(value)
  } catch {
    fail(`${name} no es una URL válida.`)
  }

  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
    fail(`${name} debe usar postgresql:// o postgres://.`)
  }

  if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
    fail(`${name} debe apuntar a localhost o 127.0.0.1.`)
  }

  if (url.port !== env.POSTGRES_PORT) {
    fail(`${name} debe usar el puerto ${env.POSTGRES_PORT}.`)
  }

  if (decodeURIComponent(url.username) !== env.POSTGRES_USER) {
    fail(`${name} debe usar el usuario ${env.POSTGRES_USER}.`)
  }

  if (decodeURIComponent(url.password) !== env.POSTGRES_PASSWORD) {
    fail(`${name} debe usar la contraseña de POSTGRES_PASSWORD.`)
  }

  if (url.pathname !== `/${expectedDatabase}`) {
    fail(`${name} debe apuntar a la base ${expectedDatabase}.`)
  }

  if (url.search !== '' || url.hash !== '') {
    fail(`${name} no debe incluir parámetros ni fragmentos.`)
  }
}

export function maskUrl(value) {
  const url = new URL(value)
  if (url.password !== '') {
    url.password = '***'
  }
  return url.toString()
}

function run(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    ...options,
  })
}

function compareVersions(left, right) {
  const leftParts = left.split('.')
  const rightParts = right.split('.')
  const length = Math.max(leftParts.length, rightParts.length)

  for (let index = 0; index < length; index += 1) {
    const leftValue = Number.parseInt(leftParts[index] ?? '0', 10)
    const rightValue = Number.parseInt(rightParts[index] ?? '0', 10)

    if (!Number.isNaN(leftValue) && !Number.isNaN(rightValue) && leftValue !== rightValue) {
      return leftValue - rightValue
    }
  }

  return 0
}

export function assertDockerAvailable() {
  const composeVersion = run('docker', ['compose', 'version', '--short'])

  if (composeVersion.error || composeVersion.status !== 0) {
    fail('Docker Compose no está disponible. Instala Docker Compose v2.20 o superior.')
  }

  const version = composeVersion.stdout.trim().replace(/^v/, '')
  if (version === '' || compareVersions(version, MIN_COMPOSE_VERSION) < 0) {
    fail(
      `Docker Compose ${version || 'desconocido'} no es compatible. Se requiere v${MIN_COMPOSE_VERSION} o superior.`,
    )
  }

  const info = run('docker', ['info'], { stdio: 'ignore' })
  if (info.error || info.status !== 0) {
    fail(
      'Docker no está disponible. Inicia Docker Desktop o el daemon de Docker y vuelve a intentar.',
    )
  }
}

export function compose(args, options = {}) {
  return run('docker', ['compose', '--env-file', ENV_FILE, '-f', COMPOSE_FILE, ...args], options)
}

function composeOutput(result) {
  return `${result.stdout ?? ''}${result.stderr ?? ''}`.trim()
}

export function composeFailure(result, action, port) {
  const output = composeOutput(result)

  if (
    /port is already allocated|address already in use|ports are not available|bind for/i.test(
      output,
    )
  ) {
    return `El puerto ${port} está ocupado. Cambia POSTGRES_PORT y las URL en .env, o libera el puerto.`
  }

  if (
    /failed to connect to the docker API|Cannot connect to the Docker daemon|Is the docker daemon running|permission denied while trying to connect/i.test(
      output,
    )
  ) {
    return 'Docker no está disponible. Inicia Docker Desktop o el daemon de Docker y vuelve a intentar.'
  }

  return `No se pudo ${action}.${output === '' ? '' : `\n${output}`}`
}

function sleep(milliseconds) {
  return new Promise((resolvePromise) => {
    setTimeout(resolvePromise, milliseconds)
  })
}

export function containerId() {
  const result = compose(['ps', '-q', '--all', SERVICE])

  if (result.error || result.status !== 0) {
    return null
  }

  return result.stdout.trim().split('\n')[0] || null
}

export function containerState(id) {
  const result = run('docker', [
    'inspect',
    '--format',
    '{{if eq .State.Status "running"}}{{if .State.Health}}{{.State.Health.Status}}{{else}}running{{end}}{{else}}{{.State.Status}}{{end}}',
    id,
  ])

  if (result.error || result.status !== 0) {
    return 'desconocido'
  }

  return result.stdout.trim() || 'desconocido'
}

function showLogs() {
  const result = compose(['logs', '--tail', '50', SERVICE])
  const output = composeOutput(result)

  if (output !== '') {
    console.error(output)
  }
}

export async function waitForHealthy(timeoutMs) {
  const deadline = Date.now() + timeoutMs
  let state = 'no creado'

  while (Date.now() < deadline) {
    const id = containerId()

    if (id !== null) {
      state = containerState(id)

      if (state === 'healthy') {
        return
      }

      if (state === 'unhealthy' || state === 'exited' || state === 'dead') {
        break
      }
    }

    await sleep(1000)
  }

  showLogs()
  fail(`El servicio no quedó saludable en ${timeoutMs} ms (estado: ${state}).`)
}

function queryDatabase(config, database, sql) {
  const result = compose([
    'exec',
    '-T',
    SERVICE,
    'psql',
    '-U',
    config.env.POSTGRES_USER,
    '-d',
    database,
    '-tAc',
    sql,
  ])

  if (result.error || result.status !== 0) {
    fail(`La verificación de ${database} falló.\n${composeOutput(result)}`)
  }

  return result.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
}

export function verifyDatabases(config) {
  const databases = queryDatabase(
    config,
    'postgres',
    "SELECT datname FROM pg_database WHERE datname IN ('cpgmae_dev', 'cpgmae_test') ORDER BY datname",
  )

  for (const database of [DEVELOPMENT_DB, TEST_DB]) {
    if (!databases.includes(database)) {
      fail(`No se encontró la base ${database} después del arranque.`)
    }

    const extensions = queryDatabase(
      config,
      database,
      "SELECT extname FROM pg_extension WHERE extname IN ('pg_trgm', 'unaccent') ORDER BY extname",
    )

    for (const extension of ['pg_trgm', 'unaccent']) {
      if (!extensions.includes(extension)) {
        fail(`No se encontró la extensión ${extension} en ${database}.`)
      }
    }
  }
}

export function printSummary(config) {
  log('PostgreSQL local saludable.')
  log(`Base de desarrollo: ${maskUrl(config.env.DATABASE_URL)}`)
  log(`Base de pruebas: ${maskUrl(config.env.TEST_DATABASE_URL)}`)
  log('Comandos disponibles: pnpm db:status, db:logs, db:down y db:reset.')
}

export async function startDatabase(config) {
  const result = compose(['up', '-d'])

  if (result.error) {
    fail(
      'Docker no está disponible. Inicia Docker Desktop o el daemon de Docker y vuelve a intentar.',
    )
  }

  if (result.status !== 0) {
    fail(composeFailure(result, 'iniciar el servicio', config.port))
  }

  await waitForHealthy(config.timeoutMs)
  verifyDatabases(config)
  printSummary(config)
}

export async function confirmReset() {
  const readline = createInterface({ input: process.stdin, output: process.stdout })

  try {
    const answer = await readline.question(
      'Esto eliminará el volumen cpgmae-dev_pgdata y todos los datos locales. Escribe "si" para continuar: ',
    )

    return /^(s|si|sí|y|yes)$/i.test(answer.trim())
  } finally {
    readline.close()
  }
}

export async function runMain(main) {
  try {
    await main()
  } catch (error) {
    console.error(`[db] ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
