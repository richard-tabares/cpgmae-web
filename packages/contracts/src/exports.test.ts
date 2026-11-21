import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import * as audit from './audit/index.js'
import * as auth from './auth/index.js'
import * as content from './content/index.js'
import * as media from './media/index.js'
import * as mission from './mission/index.js'
import * as rbac from './rbac/index.js'
import * as users from './users/index.js'
import * as pqrsd from './pqrsd/index.js'
import * as search from './search/index.js'
import * as security from './security/index.js'
import * as transparency from './transparency/index.js'

const emptyDomainEntries = [['transparency', transparency]] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

describe('puntos de entrada', () => {
  it('declara los trece exports del paquete', async () => {
    const manifestText = await readFile(new URL('../package.json', import.meta.url), 'utf8')
    const manifest = JSON.parse(manifestText) as unknown
    if (!isRecord(manifest) || !isRecord(manifest.exports)) {
      throw new Error('El manifiesto no declara exports')
    }
    expect(Object.keys(manifest.exports).sort()).toEqual(
      [
        '.',
        './audit',
        './auth',
        './common',
        './content',
        './media',
        './mission',
        './pqrsd',
        './rbac',
        './search',
        './security',
        './transparency',
        './users',
      ].sort(),
    )
  })

  it('expone los contratos administrativos', () => {
    expect(Object.keys(users)).toContain('userSchema')
    expect(Object.keys(rbac)).toContain('roleSchema')
    expect(Object.keys(audit)).toContain('auditEventSchema')
    expect(Object.keys(media)).toContain('mediaSchema')
    expect(Object.keys(content)).toContain('documentSchema')
    expect(Object.keys(mission)).toContain('contractSchema')
    expect(Object.keys(search)).toContain('searchQuerySchema')
    expect(Object.keys(pqrsd)).toContain('pqrsdSubmissionSchema')
    expect(Object.keys(security)).toContain('csrfTokenResponseSchema')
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
