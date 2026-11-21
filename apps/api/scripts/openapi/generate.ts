import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openApiDocument } from '../../src/modules/openapi/document.js'
import { serializeOpenApiDocument } from '../../src/modules/openapi/snapshot.js'

const snapshotPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../src/modules/openapi/openapi.snapshot.json',
)
const content = serializeOpenApiDocument(openApiDocument)
await mkdir(dirname(snapshotPath), { recursive: true })
await writeFile(snapshotPath, content, 'utf8')
console.log(`OpenAPI actualizado: ${snapshotPath}`)
