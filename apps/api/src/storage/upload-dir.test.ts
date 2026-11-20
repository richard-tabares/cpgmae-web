import { randomUUID } from 'node:crypto'
import { chmod, mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_UPLOAD_DIR,
  ensureUploadDir,
  loadUploadDir,
  REPO_ROOT,
  resolveUploadDir,
} from './upload-dir.js'

const temporaryDirectories: string[] = []

async function createTemporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'cpgmae-uploads-'))
  temporaryDirectories.push(directory)
  return directory
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

describe('loadUploadDir', () => {
  it('usa el valor por defecto en desarrollo', () => {
    expect(loadUploadDir({})).toBe(DEFAULT_UPLOAD_DIR)
  })

  it('conserva un valor explícito sin espacios', () => {
    expect(loadUploadDir({ UPLOAD_DIR: '  /data/uploads  ' })).toBe('/data/uploads')
  })

  it('exige UPLOAD_DIR en producción', () => {
    expect(() => loadUploadDir({ NODE_ENV: 'production' })).toThrow(/UPLOAD_DIR/)
  })

  it('exige una ruta absoluta en producción', () => {
    expect(() => loadUploadDir({ NODE_ENV: 'production', UPLOAD_DIR: 'var/uploads' })).toThrow(
      /absoluta/,
    )
  })

  it('rechaza un valor vacío', () => {
    expect(() => loadUploadDir({ UPLOAD_DIR: '   ' })).toThrow(/vacío/)
  })
})

describe('resolveUploadDir', () => {
  it('resuelve una ruta relativa desde la raíz indicada', () => {
    const base = '/tmp/cpgmae-base'

    expect(resolveUploadDir('./var/uploads', base)).toBe(resolve(base, 'var/uploads'))
  })

  it('conserva una ruta absoluta', () => {
    expect(resolveUploadDir('/var/lib/cpgmae/uploads')).toBe('/var/lib/cpgmae/uploads')
  })

  it('rechaza rutas dentro de apps/web/public', () => {
    expect(() => resolveUploadDir('apps/web/public/uploads', REPO_ROOT)).toThrow(
      /apps\/web\/public/,
    )
  })

  it('rechaza rutas dentro de web-legacy', () => {
    expect(() => resolveUploadDir('web-legacy/uploads', REPO_ROOT)).toThrow(/web-legacy/)
  })

  it('rechaza la raíz del repositorio', () => {
    expect(() => resolveUploadDir('.', REPO_ROOT)).toThrow(/raíz del repositorio/)
  })

  it('rechaza la raíz del sistema de archivos', () => {
    expect(() => resolveUploadDir('/', REPO_ROOT)).toThrow(/raíz del sistema/)
  })
})

describe('ensureUploadDir', () => {
  it('crea la carpeta con permisos 0750', async () => {
    const base = await createTemporaryDirectory()

    const absolute = await ensureUploadDir('./uploads', { baseDir: base, enforceMode: true })
    const stats = await stat(absolute)

    expect(stats.isDirectory()).toBe(true)
    expect(stats.mode & 0o777).toBe(0o750)
  })

  it('es idempotente', async () => {
    const base = await createTemporaryDirectory()

    const first = await ensureUploadDir('./uploads', { baseDir: base, enforceMode: true })
    const second = await ensureUploadDir('./uploads', { baseDir: base, enforceMode: true })

    expect(second).toBe(first)
    expect((await stat(second)).mode & 0o777).toBe(0o750)
  })

  it('conserva los permisos de una carpeta externa existente', async () => {
    const base = await createTemporaryDirectory()
    const target = join(base, 'uploads')
    await mkdir(target, { mode: 0o700 })
    await chmod(target, 0o700)

    const absolute = await ensureUploadDir(target, { enforceMode: false })

    expect((await stat(absolute)).mode & 0o777).toBe(0o700)
  })

  it('rechaza una ruta que es un archivo', async () => {
    const base = await createTemporaryDirectory()
    const target = join(base, 'uploads')
    await writeFile(target, 'no es un directorio')

    await expect(ensureUploadDir(target, { baseDir: base })).rejects.toThrow(/no es un directorio/)
  })

  it('rechaza una ruta dentro de apps/web/public', async () => {
    await expect(
      ensureUploadDir('apps/web/public/uploads', { baseDir: REPO_ROOT }),
    ).rejects.toThrow(/apps\/web\/public/)
  })

  it.skipIf(process.getuid?.() === 0)('rechaza una carpeta no escribible', async () => {
    const base = await createTemporaryDirectory()
    const target = join(base, 'uploads')
    await mkdir(target, { mode: 0o500 })
    await chmod(target, 0o500)

    try {
      await expect(ensureUploadDir(target, { enforceMode: false })).rejects.toThrow(/escribible/)
    } finally {
      await chmod(target, 0o700)
    }
  })

  it('ajusta a 0750 una carpeta local del repositorio', async () => {
    const relative = `var/uploads-test-${randomUUID()}`

    const absolute = await ensureUploadDir(relative, { baseDir: REPO_ROOT })

    try {
      expect((await stat(absolute)).mode & 0o777).toBe(0o750)
    } finally {
      await rm(absolute, { recursive: true, force: true })
    }
  })
})
