import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { loadEnvFile, resolveEnvFilePath } from './env-file.js'

const directories: string[] = []

async function createDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'cpgmae-env-'))
  directories.push(directory)
  return directory
}

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true })))
  delete process.env.CPGMAE_TEST_ENV_VALUE
})

describe('resolveEnvFilePath', () => {
  it('encuentra el .env del directorio actual', async () => {
    const directory = await createDirectory()
    const file = join(directory, '.env')
    await writeFile(file, 'CPGMAE_TEST_ENV_VALUE=actual\n')

    expect(resolveEnvFilePath({ cwd: directory, explicitPath: '' })).toBe(file)
  })

  it('devuelve undefined cuando no existe ningún archivo', async () => {
    const directory = await createDirectory()

    expect(resolveEnvFilePath({ cwd: directory, explicitPath: '' })).toBeUndefined()
  })

  it('usa la ruta explícita si existe', async () => {
    const directory = await createDirectory()
    const file = join(directory, 'custom.env')
    await writeFile(file, 'CPGMAE_TEST_ENV_VALUE=explicito\n')

    expect(resolveEnvFilePath({ cwd: directory, explicitPath: file })).toBe(file)
  })
})

describe('loadEnvFile', () => {
  it('carga las variables del archivo', async () => {
    const directory = await createDirectory()
    const file = join(directory, '.env')
    await writeFile(file, 'CPGMAE_TEST_ENV_VALUE=desde-archivo\n')

    expect(loadEnvFile({ cwd: directory, explicitPath: '' })).toBe(file)
    expect(process.env.CPGMAE_TEST_ENV_VALUE).toBe('desde-archivo')
  })

  it('no falla cuando el archivo no existe', async () => {
    const directory = await createDirectory()

    expect(loadEnvFile({ cwd: directory, explicitPath: '' })).toBeUndefined()
  })

  it('falla cuando la ruta explícita no existe', async () => {
    const directory = await createDirectory()

    expect(() => loadEnvFile({ explicitPath: join(directory, 'missing.env') })).toThrow(
      /No se encontró/,
    )
  })
})
