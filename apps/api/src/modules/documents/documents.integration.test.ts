import { eq } from 'drizzle-orm'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pino from 'pino'
import { afterEach, describe, expect, it } from 'vitest'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import { createAuditService } from '../auth/audit.js'
import { createMediaRepository } from '../media/media.repository.js'
import { createMediaService } from '../media/media.service.js'
import { createDocumentsRepository } from './documents.repository.js'
import { createDocumentsService } from './documents.service.js'

let tempDir: string | null = null

async function uploadDir(): Promise<string> {
  tempDir ??= await mkdtemp(join(tmpdir(), 'cpgmae-documents-'))
  return tempDir
}

function pdf(): Buffer {
  return Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n')
}

afterEach(async () => {
  if (tempDir !== null) await rm(tempDir, { recursive: true, force: true })
  tempDir = null
})

describe('documentos y medios', () => {
  it('crea, versiona, elimina y restaura un documento', async () => {
    const dir = await uploadDir()

    await withRollbackTransaction(async (db) => {
      const [user] = await db
        .insert(schema.users)
        .values({ name: 'Editor', email: 'editor-docs@example.test' })
        .returning({ id: schema.users.id })
      if (user === undefined) throw new Error('No se creó el usuario.')

      const logger = pino({ level: 'silent' })
      const audit = createAuditService({ db, logger })
      const mediaService = createMediaService({
        repository: createMediaRepository(db),
        audit,
        uploadDir: dir,
      })
      const documentsService = createDocumentsService({
        repository: createDocumentsRepository(db),
        mediaService,
        audit,
      })
      const actor = { userId: user.id }

      const first = await mediaService.upload(
        { buffer: pdf(), originalName: 'informe.pdf', mimeType: 'application/pdf' },
        actor,
      )
      const created = await documentsService.create(
        {
          title: 'Informe de gestión',
          slug: 'informe-gestion',
          description: 'Informe anual',
          documentType: 'informe',
          publicationDate: '2026-01-15',
          source: 'CPGMAE',
          author: 'Equipo',
          mediaId: first.media.id,
          accessibilityChecked: true,
          transparencySectionCodes: ['normatividad'],
        },
        actor,
      )

      expect(created.document.currentVersion).toBe(1)
      expect(created.document.transparencySectionCodes).toContain('normatividad')

      const versions = await documentsService.versions(created.document.id)
      expect(versions).toHaveLength(1)

      const [publicMedia] = await db
        .select({ visibility: schema.media.visibility })
        .from(schema.media)
        .where(eq(schema.media.id, first.media.id))
      expect(publicMedia?.visibility).toBe('public')

      const second = await mediaService.upload(
        { buffer: pdf(), originalName: 'informe-v2.pdf', mimeType: 'application/pdf' },
        actor,
      )
      const version = await documentsService.addVersion(
        created.document.id,
        { mediaId: second.media.id, accessibilityChecked: true, notes: 'Corrección' },
        actor,
      )
      expect(version.version).toBe(2)

      await documentsService.delete(created.document.id, actor)
      const [privateMedia] = await db
        .select({ visibility: schema.media.visibility })
        .from(schema.media)
        .where(eq(schema.media.id, second.media.id))
      expect(privateMedia?.visibility).toBe('private')

      await documentsService.restore(created.document.id, actor)
      const [restoredMedia] = await db
        .select({ visibility: schema.media.visibility })
        .from(schema.media)
        .where(eq(schema.media.id, second.media.id))
      expect(restoredMedia?.visibility).toBe('public')
    })
  })
})
