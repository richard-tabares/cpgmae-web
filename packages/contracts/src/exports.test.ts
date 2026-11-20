import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import * as auth from './auth/index.js'
import * as content from './content/index.js'
import * as pqrsd from './pqrsd/index.js'
import * as transparency from './transparency/index.js'

const emptyDomainEntries = [
  ['content', content],
  ['transparency', transparency],
  ['pqrsd', pqrsd],
] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

describe('puntos de entrada', () => {
  it('declara los seis exports del paquete', async () => {
    const manifestText = await readFile(new URL('../package.json', import.meta.url), 'utf8')
    const manifest = JSON.parse(manifestText) as unknown
    if (!isRecord(manifest) || !isRecord(manifest.exports)) {
      throw new Error('El manifiesto no declara exports')
    }
    expect(Object.keys(manifest.exports).sort()).toEqual(
      ['.', './auth', './common', './content', './pqrsd', './transparency'].sort(),
    )
  })

  it('expone los contratos de autenticación', () => {
    expect(Object.keys(auth).sort()).toEqual(
      ['authMeDataSchema', 'authMeResponseSchema', 'authSessionSchema', 'authUserSchema'].sort(),
    )
  })

  it.each(emptyDomainEntries)('el punto de entrada %s está vacío', (_name, module) => {
    expect(Object.keys(module)).toEqual([])
  })
})
