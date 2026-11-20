import { randomUUID } from 'node:crypto'
import { count, eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import * as schema from './schema/index.js'
import { withRollbackTransaction } from './test/helpers.js'

const OLD_DATE = new Date('2020-01-01T00:00:00.000Z')

function mediaValues() {
  const suffix = randomUUID()
  return {
    storageKey: `fixtures/test-${suffix}.pdf`,
    originalName: `test-${suffix}.pdf`,
    mimeType: 'application/pdf',
    extension: 'pdf',
    sizeBytes: 1024,
    checksumSha256: suffix.padEnd(64, '0').slice(0, 64),
    kind: 'document',
  }
}

function pageValues(slug: string) {
  return {
    title: 'Página de prueba',
    slug,
    section: 'institucional',
    bodyHtml: '<p>Contenido de prueba</p>',
    bodyText: 'contenido de prueba convocatoria institucional',
  }
}

describe('modelo de datos de fase 2', () => {
  it('registra la URL canónica y sincroniza la búsqueda', async () => {
    await withRollbackTransaction(async (db) => {
      const slug = `pagina-${randomUUID()}`
      const [page] = await db
        .insert(schema.pages)
        .values(pageValues(slug))
        .returning({ id: schema.pages.id })

      if (page === undefined) throw new Error('No se creó la página de prueba')

      const [registry] = await db
        .select({ url: schema.urlRegistry.url })
        .from(schema.urlRegistry)
        .where(eq(schema.urlRegistry.contentId, page.id))
      expect(registry?.url).toBe(`/institucional/${slug}`)

      const [search] = await db
        .select({ title: schema.searchDocuments.title })
        .from(schema.searchDocuments)
        .where(eq(schema.searchDocuments.contentId, page.id))
      expect(search?.title).toBe('Página de prueba')

      const matches = await db
        .select({ id: schema.searchDocuments.id })
        .from(schema.searchDocuments)
        .where(
          sql`${schema.searchDocuments.searchVector} @@ plainto_tsquery('spanish', 'convocatoria')`,
        )
      expect(matches.length).toBeGreaterThan(0)
    })
  })

  it('retira de la búsqueda el contenido eliminado lógicamente', async () => {
    await withRollbackTransaction(async (db) => {
      const slug = `pagina-${randomUUID()}`
      const [page] = await db
        .insert(schema.pages)
        .values(pageValues(slug))
        .returning({ id: schema.pages.id })

      if (page === undefined) throw new Error('No se creó la página de prueba')

      await db
        .update(schema.pages)
        .set({ deletedAt: new Date() })
        .where(eq(schema.pages.id, page.id))

      const remaining = await db
        .select({ id: schema.searchDocuments.id })
        .from(schema.searchDocuments)
        .where(eq(schema.searchDocuments.contentId, page.id))
      expect(remaining).toHaveLength(0)

      const [registry] = await db
        .select({ url: schema.urlRegistry.url })
        .from(schema.urlRegistry)
        .where(eq(schema.urlRegistry.contentId, page.id))
      expect(registry?.url).toBe(`/institucional/${slug}`)

      await expect(
        db.insert(schema.pages).values(pageValues(slug)),
      ).rejects.toThrow()
    })
  })

  it('rechaza una URL canónica duplicada entre contenido y redirección', async () => {
    await withRollbackTransaction(async (db) => {
      const slug = `pagina-${randomUUID()}`
      await db.insert(schema.pages).values(pageValues(slug))

      await expect(
        db.insert(schema.redirects).values({
          fromPath: `/institucional/${slug}`,
          toPath: '/',
        }),
      ).rejects.toThrow()
    })
  })

  it('modela noticias con varias categorías y etiquetas', async () => {
    await withRollbackTransaction(async (db) => {
      const [news] = await db
        .insert(schema.news)
        .values({
          title: 'Noticia de prueba',
          slug: `noticia-${randomUUID()}`,
          bodyHtml: '<p>Noticia</p>',
          bodyText: 'Noticia de prueba',
        })
        .returning({ id: schema.news.id })

      if (news === undefined) throw new Error('No se creó la noticia')

      const [categoryA] = await db
        .insert(schema.newsCategories)
        .values({ name: 'Categoría A', slug: `cat-a-${randomUUID()}` })
        .returning({ id: schema.newsCategories.id })
      const [categoryB] = await db
        .insert(schema.newsCategories)
        .values({ name: 'Categoría B', slug: `cat-b-${randomUUID()}` })
        .returning({ id: schema.newsCategories.id })
      const [tag] = await db
        .insert(schema.newsTags)
        .values({ name: 'Etiqueta', slug: `tag-${randomUUID()}` })
        .returning({ id: schema.newsTags.id })

      if (categoryA === undefined || categoryB === undefined || tag === undefined) {
        throw new Error('Faltan taxonomías de prueba')
      }

      await db.insert(schema.newsCategoryLinks).values([
        { newsId: news.id, categoryId: categoryA.id },
        { newsId: news.id, categoryId: categoryB.id },
      ])
      await db.insert(schema.newsTagLinks).values({ newsId: news.id, tagId: tag.id })

      const [categoryLinks] = await db
        .select({ value: count() })
        .from(schema.newsCategoryLinks)
        .where(eq(schema.newsCategoryLinks.newsId, news.id))
      const [tagLinks] = await db
        .select({ value: count() })
        .from(schema.newsTagLinks)
        .where(eq(schema.newsTagLinks.newsId, news.id))

      expect(categoryLinks?.value).toBe(2)
      expect(tagLinks?.value).toBe(1)
    })
  })

  it('conserva versiones de documento y rechaza versiones repetidas', async () => {
    await withRollbackTransaction(async (db) => {
      const [file] = await db.insert(schema.media).values(mediaValues()).returning({
        id: schema.media.id,
      })

      if (file === undefined) throw new Error('No se creó el medio')

      const [document] = await db
        .insert(schema.documents)
        .values({
          title: 'Documento de prueba',
          slug: `documento-${randomUUID()}`,
          description: 'Documento de prueba',
          documentType: 'informe',
          publicationDate: '2026-01-01',
          mediaId: file.id,
          checksumSha256: 'a'.repeat(64),
          currentVersion: 2,
        })
        .returning({ id: schema.documents.id })

      if (document === undefined) throw new Error('No se creó el documento')

      await db.insert(schema.documentVersions).values({
        documentId: document.id,
        version: 1,
        mediaId: file.id,
        checksumSha256: 'b'.repeat(64),
      })
      await db.insert(schema.documentVersions).values({
        documentId: document.id,
        version: 2,
        mediaId: file.id,
        checksumSha256: 'c'.repeat(64),
      })

      const [versions] = await db
        .select({ value: count() })
        .from(schema.documentVersions)
        .where(eq(schema.documentVersions.documentId, document.id))
      expect(versions?.value).toBe(2)

      await expect(
        db.insert(schema.documentVersions).values({
          documentId: document.id,
          version: 2,
          mediaId: file.id,
          checksumSha256: 'd'.repeat(64),
        }),
      ).rejects.toThrow()
    })
  })

  it('rechaza rubros repetidos en el mismo presupuesto', async () => {
    await withRollbackTransaction(async (db) => {
      const [budget] = await db
        .insert(schema.budgets)
        .values({ year: 2026 })
        .returning({ id: schema.budgets.id })

      if (budget === undefined) throw new Error('No se creó el presupuesto')

      await db.insert(schema.budgetItems).values({
        budgetId: budget.id,
        code: '1.1',
        name: 'Funcionamiento',
        category: 'gasto',
      })

      await expect(
        db.insert(schema.budgetItems).values({
          budgetId: budget.id,
          code: '1.1',
          name: 'Funcionamiento duplicado',
          category: 'gasto',
        }),
      ).rejects.toThrow()
    })
  })

  it('rechaza un recurso de dataset sin archivo ni enlace', async () => {
    await withRollbackTransaction(async (db) => {
      const [dataset] = await db
        .insert(schema.datasets)
        .values({
          name: 'Dataset de prueba',
          slug: `dataset-${randomUUID()}`,
          license: 'CC-BY-4.0',
        })
        .returning({ id: schema.datasets.id })

      if (dataset === undefined) throw new Error('No se creó el dataset')

      await expect(
        db.insert(schema.datasetResources).values({
          datasetId: dataset.id,
          name: 'Recurso vacío',
          format: 'CSV',
        }),
      ).rejects.toThrow()
    })
  })

  it('rechaza una relación repetida con Transparencia', async () => {
    await withRollbackTransaction(async (db) => {
      const [section] = await db
        .select({ id: schema.transparencySections.id })
        .from(schema.transparencySections)
        .where(eq(schema.transparencySections.code, 'info-entidad'))

      if (section === undefined) throw new Error('Falta la sección de Transparencia')

      const contentId = randomUUID()
      await db.insert(schema.transparencyItems).values({
        sectionId: section.id,
        contentType: 'page',
        contentId,
      })

      await expect(
        db.insert(schema.transparencyItems).values({
          sectionId: section.id,
          contentType: 'page',
          contentId,
        }),
      ).rejects.toThrow()
    })
  })

  it('valida el radicado único y el cierre de PQRSD', async () => {
    await withRollbackTransaction(async (db) => {
      const dueAt = new Date('2026-12-31T23:59:59.000Z')
      const radicado = `PQRSD-2026-${randomUUID()}`

      await db.insert(schema.pqrsdRequests).values({
        radicado,
        consultCode: randomUUID(),
        type: 'peticion',
        subject: 'Solicitud de prueba',
        body: 'Cuerpo de la solicitud',
        dueAt,
      })

      await expect(
        db.insert(schema.pqrsdRequests).values({
          radicado,
          consultCode: randomUUID(),
          type: 'peticion',
          subject: 'Solicitud duplicada',
          body: 'Cuerpo de la solicitud',
          dueAt,
        }),
      ).rejects.toThrow()
    })
  })

  it('exige fecha de cierre cuando la PQRSD está cerrada', async () => {
    await withRollbackTransaction(async (db) => {
      await expect(
        db.insert(schema.pqrsdRequests).values({
          radicado: `PQRSD-2026-${randomUUID()}`,
          consultCode: randomUUID(),
          type: 'peticion',
          subject: 'Solicitud cerrada',
          body: 'Cuerpo de la solicitud',
          status: 'cerrada',
          dueAt: new Date('2026-12-31T23:59:59.000Z'),
        }),
      ).rejects.toThrow()
    })
  })

  it('actualiza updated_at en las tablas nuevas', async () => {
    await withRollbackTransaction(async (db) => {
      const [page] = await db
        .insert(schema.pages)
        .values({
          ...pageValues(`pagina-${randomUUID()}`),
          createdAt: OLD_DATE,
          updatedAt: OLD_DATE,
        })
        .returning({ id: schema.pages.id })

      if (page === undefined) throw new Error('No se creó la página de prueba')

      await db
        .update(schema.pages)
        .set({ title: 'Título actualizado' })
        .where(eq(schema.pages.id, page.id))

      const [updated] = await db
        .select({ updatedAt: schema.pages.updatedAt })
        .from(schema.pages)
        .where(eq(schema.pages.id, page.id))

      expect(updated?.updatedAt.getTime()).toBeGreaterThan(OLD_DATE.getTime())
    })
  })

  it('expone el catálogo de Transparencia y la configuración inicial', async () => {
    await withRollbackTransaction(async (db) => {
      const [sections] = await db.select({ value: count() }).from(schema.transparencySections)
      const [settings] = await db.select({ value: count() }).from(schema.settings)

      expect(sections?.value).toBe(10)
      expect(settings?.value).toBeGreaterThanOrEqual(12)
    })
  })
})
