import { searchQuerySchema } from '@cpgmae/contracts/search'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import { createSearchRepository } from './search.repository.js'
import { createSearchService } from './search.service.js'

type Db = Parameters<Parameters<typeof withRollbackTransaction>[0]>[0]

function service(db: Db) {
  return createSearchService({ repository: createSearchRepository(db) })
}

async function seed(db: Db) {
  const [page] = await db
    .insert(schema.pages)
    .values({
      title: 'Transparencia pública',
      slug: 'transparencia-publica-search',
      section: 'transparencia',
      excerpt: 'Información pública de la entidad',
      bodyHtml: '<p>Información pública de la entidad.</p>',
      bodyText: 'Información pública de la entidad.',
      publishedAt: new Date('2026-01-15T12:00:00.000Z'),
    })
    .returning({ id: schema.pages.id })
  const [news] = await db
    .insert(schema.news)
    .values({
      title: 'Noticia de transparencia pública',
      slug: 'noticia-transparencia-search',
      excerpt: 'Nueva noticia de transparencia',
      bodyHtml: '<p>Nueva noticia de transparencia.</p>',
      bodyText: 'Nueva noticia de transparencia.',
      publishedAt: new Date('2026-02-10T12:00:00.000Z'),
    })
    .returning({ id: schema.news.id })
  const [norm] = await db
    .insert(schema.norms)
    .values({
      type: 'ley',
      number: 'T38-1',
      year: 2026,
      issuingEntity: 'Entidad',
      epigraph: 'Norma de transparencia pública',
      summary: 'Norma de prueba',
      publicationDate: '2026-03-01',
      slug: 'norma-transparencia-search',
    })
    .returning({ id: schema.norms.id })
  await db.insert(schema.budgets).values({ year: 2025, notes: 'Presupuesto de prueba' })

  await db.insert(schema.pages).values([
    {
      title: 'Transparencia programada zzprogramada019',
      slug: 'transparencia-programada-search',
      section: 'transparencia',
      bodyHtml: '<p>Contenido futuro.</p>',
      bodyText: 'Contenido futuro.',
      publishedAt: new Date('2030-01-01T00:00:00.000Z'),
    },
    {
      title: 'Transparencia eliminada zzeliminada019',
      slug: 'transparencia-eliminada-search',
      section: 'transparencia',
      bodyHtml: '<p>Contenido eliminado.</p>',
      bodyText: 'Contenido eliminado.',
      publishedAt: new Date('2026-01-20T12:00:00.000Z'),
    },
    {
      title: 'Participación ciudadana',
      slug: 'participacion-ciudadana-search',
      section: 'participa',
      bodyHtml: '<p>Espacio de participación.</p>',
      bodyText: 'Espacio de participación.',
      publishedAt: new Date('2026-04-01T12:00:00.000Z'),
    },
  ])
  const [deleted] = await db
    .select({ id: schema.pages.id })
    .from(schema.pages)
    .where(eq(schema.pages.slug, 'transparencia-eliminada-search'))
  if (deleted === undefined) throw new Error('No se creó la página eliminada.')
  await db
    .update(schema.pages)
    .set({ deletedAt: new Date() })
    .where(eq(schema.pages.id, deleted.id))

  const [media] = await db
    .insert(schema.media)
    .values({
      storageKey: 'fixtures/search-private.pdf',
      originalName: 'search-private.pdf',
      mimeType: 'application/pdf',
      extension: 'pdf',
      sizeBytes: 1024,
      checksumSha256: 'a'.repeat(64),
      kind: 'document',
      visibility: 'private',
    })
    .returning({ id: schema.media.id })
  if (media === undefined) throw new Error('No se creó el medio.')
  await db.insert(schema.documents).values({
    title: 'Documento privado de transparencia zzprivado019',
    slug: 'documento-privado-search',
    description: 'Documento con medio privado zzprivado019',
    documentType: 'informe',
    publicationDate: '2026-05-01',
    mediaId: media.id,
    checksumSha256: 'a'.repeat(64),
    accessibilityChecked: true,
  })

  if (page === undefined || news === undefined || norm === undefined) {
    throw new Error('No se crearon los contenidos.')
  }
  return { pageId: page.id, newsId: news.id, normId: norm.id }
}

describe('búsqueda', () => {
  it('devuelve relevancia, tipos, secciones, categorías y años', async () => {
    await withRollbackTransaction(async (db) => {
      await seed(db)
      const search = service(db)

      const result = await search.search(searchQuerySchema.parse({ q: 'transparencia' }))

      expect(result.meta.total).toBeGreaterThanOrEqual(3)
      expect(new Set(result.data.items.map((item) => item.type))).toEqual(
        new Set(['page', 'news', 'norm']),
      )
      expect(result.data.items.every((item) => item.highlight.includes('<mark>'))).toBe(true)
      expect(result.data.facets.type).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ value: 'page', count: 1 }),
          expect.objectContaining({ value: 'news', count: 1 }),
          expect.objectContaining({ value: 'norm', count: 1 }),
        ]),
      )
      expect(result.data.facets.section).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'transparencia', name: 'Transparencia', count: 1 }),
          expect.objectContaining({ code: 'noticias', name: 'Noticias', count: 1 }),
          expect.objectContaining({ code: 'normatividad', name: 'Normatividad', count: 1 }),
        ]),
      )
      expect(result.data.facets.category).toContainEqual({ value: 'ley', count: 1 })
      expect(result.data.facets.year).toContainEqual({ value: '2026', count: 3 })

      const filtered = await search.search(
        searchQuerySchema.parse({ q: 'transparencia', type: 'news', section: 'noticias' }),
      )
      expect(filtered.meta.total).toBe(1)
      expect(filtered.data.items[0]?.url).toBe('/noticias/noticia-transparencia-search')

      const byCategory = await search.search(
        searchQuerySchema.parse({ q: 'transparencia', category: 'ley' }),
      )
      expect(byCategory.data.items).toHaveLength(1)
      expect(byCategory.data.items[0]?.type).toBe('norm')

      const byDate = await search.search(
        searchQuerySchema.parse({ q: 'transparencia', from: '2026-02-01', to: '2026-02-28' }),
      )
      expect(byDate.data.items).toHaveLength(1)
      expect(byDate.data.items[0]?.type).toBe('news')
    })
  })

  it('excluye programados, eliminados y documentos con medio privado', async () => {
    await withRollbackTransaction(async (db) => {
      await seed(db)
      const search = service(db)

      expect(
        (await search.search(searchQuerySchema.parse({ q: 'zzprogramada019' }))).meta.total,
      ).toBe(0)
      expect(
        (await search.search(searchQuerySchema.parse({ q: 'zzeliminada019' }))).meta.total,
      ).toBe(0)
      expect(
        (await search.search(searchQuerySchema.parse({ q: 'zzprivado019', type: 'document' }))).meta
          .total,
      ).toBe(0)
    })
  })

  it('busca por coincidencia parcial sin distinguir tildes ni mayúsculas', async () => {
    await withRollbackTransaction(async (db) => {
      await seed(db)
      const search = service(db)

      const partial = await search.search(searchQuerySchema.parse({ q: 'transp' }))
      expect(partial.meta.total).toBe(3)
      expect(new Set(partial.data.items.map((item) => item.type))).toEqual(
        new Set(['page', 'news', 'norm']),
      )
      expect(partial.data.items.every((item) => item.highlight.includes('<mark>'))).toBe(true)

      const withoutAccent = await search.search(searchQuerySchema.parse({ q: 'participacion' }))
      expect(withoutAccent.data.items[0]?.title).toBe('Participación ciudadana')
      expect(withoutAccent.data.items[0]?.highlight).toContain('<mark>participación</mark>')

      const budget = await search.search(searchQuerySchema.parse({ q: 'presupuesto', year: 2025 }))
      expect(budget.data.items[0]?.type).toBe('budget')
      expect(budget.data.facets.year).toContainEqual({ value: '2025', count: 1 })
    })
  })

  it('combina términos con OR y prioriza coincidencias en el título', async () => {
    await withRollbackTransaction(async (db) => {
      await seed(db)
      const search = service(db)

      const combined = await search.search(
        searchQuerySchema.parse({ q: 'participacion presupuesto' }),
      )
      expect(combined.meta.total).toBe(2)
      expect(new Set(combined.data.items.map((item) => item.type))).toEqual(
        new Set(['page', 'budget']),
      )

      await db.insert(schema.pages).values([
        {
          title: 'Agenda institucional general',
          slug: 'agenda-general-search',
          section: 'otra',
          bodyHtml: '<p>Calendario escolar interno.</p>',
          bodyText: 'Calendario escolar interno.',
          publishedAt: new Date('2026-06-01T12:00:00.000Z'),
        },
        {
          title: 'Calendario institucional',
          slug: 'calendario-institucional-search',
          section: 'otra',
          bodyHtml: '<p>Contenido adicional.</p>',
          bodyText: 'Contenido adicional.',
          publishedAt: new Date('2026-05-01T12:00:00.000Z'),
        },
      ])

      const byTitle = await search.search(searchQuerySchema.parse({ q: 'calendario' }))
      expect(byTitle.meta.total).toBe(2)
      expect(byTitle.data.items[0]?.title).toBe('Calendario institucional')
      expect(byTitle.data.items[0]?.highlight).toContain('<mark>Calendario</mark>')
    })
  })

  it('trata comodines LIKE como caracteres literales', async () => {
    await withRollbackTransaction(async (db) => {
      await seed(db)
      const search = service(db)

      expect((await search.search(searchQuerySchema.parse({ q: '%%' }))).meta.total).toBe(0)
      expect((await search.search(searchQuerySchema.parse({ q: '__' }))).meta.total).toBe(0)
      expect(
        (await search.search(searchQuerySchema.parse({ q: 'trans%parencia' }))).meta.total,
      ).toBe(0)
    })
  })

  it('responde con total cero y facetas vacías', async () => {
    await withRollbackTransaction(async (db) => {
      const search = service(db)
      const result = await search.search(searchQuerySchema.parse({ q: 'inexistente' }))

      expect(result.meta.total).toBe(0)
      expect(result.data).toEqual({
        items: [],
        facets: { type: [], section: [], category: [], year: [] },
      })
    })
  })
})
