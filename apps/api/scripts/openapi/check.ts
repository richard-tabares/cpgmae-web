import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openApiDocument } from '../../src/modules/openapi/document.js'
import { serializeOpenApiDocument } from '../../src/modules/openapi/snapshot.js'

const snapshotPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../src/modules/openapi/openapi.snapshot.json',
)
const expected = serializeOpenApiDocument(openApiDocument)
const actual = await readFile(snapshotPath, 'utf8')

if (actual !== expected) {
  console.error('OpenAPI cambió respecto al snapshot versionado.')
  console.error('Ejecuta: pnpm --filter @cpgmae/api openapi:generate')
  process.exit(1)
}

console.log('OpenAPI coincide con el snapshot versionado.')
