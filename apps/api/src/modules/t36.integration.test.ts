import { and, eq } from 'drizzle-orm'
import pino from 'pino'
import { describe, expect, it } from 'vitest'
import * as schema from '../db/schema/index.js'
import { TRANSPARENCY_SECTIONS } from '../db/seed/catalogs/transparency-sections.js'
import { withRollbackTransaction } from '../db/test/helpers.js'
import { createAuditService } from './auth/audit.js'
import { createContractsRepository } from './contracts/contracts.repository.js'
import { createContractsService } from './contracts/contracts.service.js'
import { createMediaRepository } from './media/media.repository.js'
import { createMediaService } from './media/media.service.js'
import { createNormsRepository } from './norms/norms.repository.js'
import { createNormsService } from './norms/norms.service.js'
import { createTransparencyRepository } from './transparency/transparency.repository.js'
import { createTransparencyService } from './transparency/transparency.service.js'

type Db = Parameters<Parameters<typeof withRollbackTransaction>[0]>[0]

function services(db: Db) {
  const audit = createAuditService({ db, logger: pino({ level: 'silent' }) })
  const mediaService = createMediaService({
    repository: createMediaRepository(db),
    audit,
    uploadDir: '/tmp/cpgmae-t36',
  })
  return {
    transparency: createTransparencyService({
      repository: createTransparencyRepository(db),
      audit,
    }),
    norms: createNormsService({
      repository: createNormsRepository(db),
      mediaService,
      audit,
    }),
    contracts: createContractsService({
      repository: createContractsRepository(db),
      mediaService,
      audit,
    }),
  }
}

async function seed(db: Db) {
  const [user] = await db
    .insert(schema.users)
    .values({ name: 'Editor T3.6', email: 'editor-t36@example.test' })
    .returning({ id: schema.users.id })
  if (user === undefined) throw new Error('No se creó el usuario.')
  const [media] = await db
    .insert(schema.media)
    .values({
      storageKey: 'fixtures/t36.pdf',
      originalName: 't36.pdf',
      mimeType: 'application/pdf',
      extension: 'pdf',
      sizeBytes: 2048,
      checksumSha256: 'f'.repeat(64),
      kind: 'document',
      visibility: 'private',
    })
    .returning({ id: schema.media.id })
  if (media === undefined) throw new Error('No se creó el medio.')
  for (const section of TRANSPARENCY_SECTIONS) {
    await db.insert(schema.transparencySections).values(section).onConflictDoNothing()
  }
  return { userId: user.id, mediaId: media.id }
}

function dateOffset(days: number): string {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

describe('transparencia, normatividad y contratación', () => {
  it('valida secciones, ítems y landing de transparencia', async () => {
    await withRollbackTransaction(async (db) => {
      const { userId } = await seed(db)
      const { transparency, norms, contracts } = services(db)
      const actor = { userId }
      const norm = await norms.create(
        {
          type: 'ley',
          number: 'T36-1',
          year: 2026,
          issuingEntity: 'Entidad',
          epigraph: 'Norma de prueba T3.6',
          publicationDate: '2026-01-10',
          officialUrl: 'https://example.test/norma-t36',
          slug: 'norma-t36',
        },
        actor,
      )
      const contract = await contracts.create(
        {
          contractType: 'contrato',
          number: 'CT-T36-1',
          object: 'Objeto T3.6',
          contractor: 'Proveedor',
          value: '1000.00',
          status: 'celebrado',
          slug: 'contrato-t36',
        },
        actor,
      )
      const sections = await transparency.listSections()
      expect(sections.sections).toHaveLength(10)
      const normSection = sections.sections.find((section) => section.code === 'normatividad')
      const contractSection = sections.sections.find((section) => section.code === 'contratacion')
      if (normSection === undefined || contractSection === undefined) throw new Error('Secciones')

      const normSubsection = await transparency.createSubsection(
        normSection.id,
        { name: 'Normas vigentes' },
        actor,
      )
      const contractSubsection = await transparency.createSubsection(
        contractSection.id,
        { name: 'Contratos y convenios' },
        actor,
      )
      await transparency.createItem(
        { subsectionId: normSubsection.id, contentType: 'norm', contentId: norm.id },
        actor,
      )
      await transparency.createItem(
        {
          subsectionId: contractSubsection.id,
          contentType: 'contract',
          contentId: contract.id,
          position: 2,
        },
        actor,
      )
      const landing = await transparency.landing()
      const landedNorm = landing.sections.find((section) => section.id === normSection.id)
      const landedContract = landing.sections.find(
        (section) => section.id === contractSection.id,
      )
      expect(landedNorm?.itemCount).toBe(1)
      expect(landedNorm?.subsections[0]?.items[0]?.contentUrl).toBe('/normatividad/norma-t36')
      expect(landedContract?.recentItems[0]?.contentUrl).toBe('/contratacion/contrato-t36')
      expect(landedContract?.subsections[0]?.items[0]?.contentUrl).toBe(
        '/contratacion/contrato-t36',
      )
      const detail = await transparency.getSection('normatividad')
      expect(detail.items[0]?.contentUrl).toBe('/normatividad/norma-t36')

      await transparency.updateSection(normSection.id, { notApplicable: true }, actor).then(
        () => Promise.reject(new Error('Debió fallar')),
        (error: unknown) => expect(error).toMatchObject({ code: 'VALIDATION_ERROR' }),
      )
      await transparency.updateSection(
        normSection.id,
        { notApplicable: true, justification: 'No aplica por prueba.' },
        actor,
      )
      await expect(transparency.deleteSection()).rejects.toMatchObject({ code: 'CONFLICT' })

      const item = await transparency.listItems(normSubsection.id)
      await transparency.deleteItem(item.items[0]?.id ?? '', actor)
      expect((await transparency.listItems(normSubsection.id)).items).toHaveLength(0)
    })
  })

  it('gestiona normas, duplicados, 301 y comentarios moderados', async () => {
    await withRollbackTransaction(async (db) => {
      const { userId, mediaId } = await seed(db)
      const { norms } = services(db)
      const actor = { userId }
      const norm = await norms.create(
        {
          type: 'decreto',
          number: 'T36-2',
          year: 2026,
          issuingEntity: 'Entidad',
          epigraph: 'Norma con comentarios',
          publicationDate: '2026-02-01',
          officialUrl: 'https://example.test/norma',
          mediaId,
          slug: 'norma-comentarios',
        },
        actor,
      )
      await expect(
        norms.create(
          {
            type: 'decreto',
            number: 'T36-2',
            year: 2026,
            issuingEntity: 'Entidad',
            epigraph: 'Duplicada',
            publicationDate: '2026-02-01',
            slug: 'norma-duplicada',
          },
          actor,
        ),
      ).rejects.toMatchObject({ code: 'CONFLICT' })
      await norms.update(norm.id, { slug: 'norma-comentarios-2' }, actor)
      const [redirect] = await db
        .select()
        .from(schema.redirects)
        .where(eq(schema.redirects.fromPath, '/normatividad/norma-comentarios'))
      expect(redirect?.toPath).toBe('/normatividad/norma-comentarios-2')

      const project = await norms.createProject(
        {
          commentType: 'proyecto_normativo',
          normId: norm.id,
          title: 'Proyecto de prueba',
          body: 'Consulta pública.',
          commentPeriodStart: dateOffset(-1),
          commentPeriodEnd: dateOffset(1),
        },
        actor,
      )
      const pending = await norms.createPublicComment({
        parentId: project.id,
        authorName: 'Ciudadanía',
        authorEmail: 'ciudadania@example.test',
        body: 'Comentario pendiente',
      })
      expect((await norms.publicComments('norma-comentarios-2')).comments).toHaveLength(0)
      await norms.moderate(pending.id, { status: 'aprobado' }, actor)
      const published = await norms.publicComments('norma-comentarios-2')
      expect(published.comments[0]?.body).toBe('Comentario pendiente')
      expect(published.comments[0]).not.toHaveProperty('authorEmail')
      const [indexed] = await db
        .select()
        .from(schema.searchDocuments)
        .where(
          and(
            eq(schema.searchDocuments.contentType, 'norm_comment'),
            eq(schema.searchDocuments.contentId, pending.id),
          ),
        )
      expect(indexed?.url).toContain('#comentario-')

      await norms.delete(norm.id, actor)
      const [hidden] = await db
        .select()
        .from(schema.searchDocuments)
        .where(
          and(
            eq(schema.searchDocuments.contentType, 'norm_comment'),
            eq(schema.searchDocuments.contentId, pending.id),
          ),
        )
      expect(hidden).toBeUndefined()
      await norms.restore(norm.id, actor)
      const [restoredIndex] = await db
        .select()
        .from(schema.searchDocuments)
        .where(
          and(
            eq(schema.searchDocuments.contentType, 'norm_comment'),
            eq(schema.searchDocuments.contentId, pending.id),
          ),
        )
      expect(restoredIndex?.url).toBe(`/normatividad/norma-comentarios-2#comentario-${pending.id}`)

      const closed = await norms.createProject(
        {
          commentType: 'proyecto_normativo',
          normId: norm.id,
          title: 'Proyecto cerrado',
          body: 'Periodo vencido.',
          commentPeriodStart: '2020-01-01',
          commentPeriodEnd: '2020-01-31',
        },
        actor,
      )
      await expect(
        norms.createPublicComment({
          parentId: closed.id,
          authorName: 'Ciudadanía',
          authorEmail: 'ciudadania@example.test',
          body: 'Fuera de periodo',
        }),
      ).rejects.toMatchObject({ code: 'CONFLICT' })
    })
  })

  it('gestiona contratos, documentos, fechas y borrado lógico', async () => {
    await withRollbackTransaction(async (db) => {
      const { userId, mediaId } = await seed(db)
      const { contracts } = services(db)
      const actor = { userId }
      const contract = await contracts.create(
        {
          contractType: 'convenio',
          number: 'CV-T36-1',
          object: 'Convenio T3.6',
          contractor: 'Aliado',
          value: '0.00',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
          status: 'en_ejecucion',
          secopUrl: 'https://www.colombiacompra.gov.co/',
          slug: 'convenio-t36',
        },
        actor,
      )
      await expect(
        contracts.create(
          {
            contractType: 'contrato',
            number: 'CV-T36-1',
            object: 'Duplicado',
            contractor: 'Otro',
            value: '1.00',
            status: 'celebrado',
            slug: 'contrato-duplicado',
          },
          actor,
        ),
      ).rejects.toMatchObject({ code: 'CONFLICT' })
      await expect(
        contracts.update(contract.id, { endDate: '2025-12-31' }, actor),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })

      const document = await contracts.addDocument(
        contract.id,
        { mediaId, documentType: 'convenio', title: 'Convenio firmado' },
        actor,
      )
      expect((await contracts.getBySlug('convenio-t36')).documents).toHaveLength(1)
      await contracts.removeDocument(contract.id, document.id, actor)
      expect((await contracts.getBySlug('convenio-t36')).documents).toHaveLength(0)

      await contracts.update(contract.id, { slug: 'convenio-t36-2' }, actor)
      const [redirect] = await db
        .select()
        .from(schema.redirects)
        .where(eq(schema.redirects.fromPath, '/contratacion/convenio-t36'))
      expect(redirect?.toPath).toBe('/contratacion/convenio-t36-2')

      await contracts.delete(contract.id, actor)
      expect((await contracts.listPublic({ page: 1, pageSize: 20 })).items).toHaveLength(0)
      await expect(contracts.restore(contract.id, actor)).resolves.toMatchObject({
        id: contract.id,
      })
    })
  })
})
