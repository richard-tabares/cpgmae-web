import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { configPackage } from './index.js'

const artifacts = [
  'eslint/base.mjs',
  'prettier/index.mjs',
  'tsconfig/base.json',
  'tsconfig/node.json',
  'tsconfig/nextjs.json',
]

describe('@cpgmae/config', () => {
  it('declara las configuraciones que expone', () => {
    expect(configPackage.provides).toEqual(['eslint', 'prettier', 'typescript'])
  })

  it.each(artifacts)('expone el artefacto %s', async (artifact) => {
    const content = await readFile(new URL(`../${artifact}`, import.meta.url), 'utf8')
    expect(content.length).toBeGreaterThan(0)
  })
})
