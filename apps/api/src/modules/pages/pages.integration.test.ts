import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import pino from 'pino'
import { describe, expect, it } from 'vitest'
import * as schema from '../../db/schema/index.js'
import { withRollbackTransaction } from '../../db/test/helpers.js'
import { createAuditService } from '../auth/audit.js'
import { createPagesRepository } from './pages.repository.js'
import { createPagesService } from './pages.service.js'
import { createNewsRepository } from '../news/news.repository.js'
import { createNewsService } from '../news/news.service.js'
import { createMediaRepository } from '../media/media.repository.js'
import { createMediaService } from '../media/media.service.js'

function services(db: Parameters<Parameters<typeof withRollbackTransaction>[0]>[0]) {
  const logger = pino({ level: 'silent' })
  const audit = createAuditService({ db, logger })
  const jobQueue = { enqueueContentRevalidation: () => Promise.resolve() }
  const mediaService = createMediaService({
    repository: createMediaRepository(db),
    audit,
    uploadDir: '/tmp/cpgmae-test-media',
  })
  return {
    pages: createPagesService({
      repository: createPagesRepository(db),
      mediaService,
      audit,
      jobQueue,
    }),
    news: createNewsService({
      repository: createNewsRepository(db),
      mediaService,
      audit,
      jobQueue,
      siteUrl: 'https://cpgmae.test',
    }),
    newsRepository: createNewsRepository(db),
    mediaService,
  }
}

async function insertDocumentMedia(
  db: Parameters<Parameters<typeof withRollbackTransaction>[0]>[0],
  originalName: string,
) {
  const [media] = await db
    .insert(schema.media)
    .values({
      storageKey: `test/${randomUUID()}.pdf`,
      originalName,
      mimeType: 'application/pdf',
      extension: 'pdf',
      sizeBytes: 2048,
      checksumSha256: 'a'.repeat(64),
      kind: 'document',
      visibility: 'public',
    })
    .returning()
  if (media === undefined) throw new Error('No se creó el medio de prueba.')
  return media
}

describe('páginas y noticias', () => {
  it('publica, programa, redirige, elimina y restaura páginas', async () => {
    await withRollbackTransaction(async (db) => {
      const [user] = await db
        .insert(schema.users)
        .values({ name: 'Editor', email: 'editor-pages@example.test' })
        .returning({ id: schema.users.id })
      if (user === undefined) throw new Error('No se creó el usuario.')

      const { pages } = services(db)
      const actor = { userId: user.id }
      const today = new Date(Date.now() - 60_000).toISOString()
      const future = new Date(Date.now() + 86_400_000).toISOString()

      const page = await pages.create(
        {
          title: 'Página T3.4',
          slug: 'pagina-t34',
          section: 'institucional',
          bodyHtml: '<p>Contenido</p><script>alert(1)</script>',
          publishedAt: today,
        },
        actor,
      )
      expect(page.status).toBe('published')
      expect(page.bodyHtml).not.toContain('script')

      const scheduled = await pages.create(
        {
          title: 'Programada T3.4',
          slug: 'programada-t34',
          section: 'institucional',
          bodyHtml: '<p>Futuro</p>',
          publishedAt: future,
        },
        actor,
      )
      expect(scheduled.status).toBe('scheduled')
      expect((await pages.preview(scheduled.id)).status).toBe('scheduled')

      const publicList = await pages.listPublic({ page: 1, pageSize: 100, q: 'T3.4' })
      expect(publicList.items.map((item) => item.slug)).toEqual(['pagina-t34'])
      expect(await pages.getBySlug('pagina-t34')).toMatchObject({ id: page.id })
      await expect(pages.getBySlug('programada-t34')).rejects.toThrow('No se encontró')

      const updated = await pages.update(page.id, { slug: 'pagina-t34-actualizada' }, actor)
      expect(updated.url).toBe('/institucional/pagina-t34-actualizada')

      const [redirect] = await db
        .select()
        .from(schema.redirects)
        .where(eq(schema.redirects.fromPath, '/institucional/pagina-t34'))
      expect(redirect?.statusCode).toBe(301)
      expect(redirect?.toPath).toBe('/institucional/pagina-t34-actualizada')

      const [oldRegistry] = await db
        .select()
        .from(schema.urlRegistry)
        .where(eq(schema.urlRegistry.url, '/institucional/pagina-t34'))
      expect(oldRegistry?.kind).toBe('redirect')

      await pages.delete(page.id, actor)
      const [deletedSearch] = await db
        .select()
        .from(schema.searchDocuments)
        .where(eq(schema.searchDocuments.contentId, page.id))
      expect(deletedSearch).toBeUndefined()

      await db
        .update(schema.urlRegistry)
        .set({ contentType: 'redirect' })
        .where(eq(schema.urlRegistry.url, '/institucional/pagina-t34-actualizada'))
      await expect(pages.restore(page.id, actor)).rejects.toThrow('reservada')
    })
  })

  it('crea noticias con categorías, RSS y búsqueda sincronizada', async () => {
    await withRollbackTransaction(async (db) => {
      const [user] = await db
        .insert(schema.users)
        .values({ name: 'Editor', email: 'editor-news@example.test' })
        .returning({ id: schema.users.id })
      if (user === undefined) throw new Error('No se creó el usuario.')

      const { news } = services(db)
      const actor = { userId: user.id }
      const category = await news.createCategory({ name: 'Gestión Pública' })
      const tag = await news.createTag({ name: 'Actualidad' })

      const published = await news.create(
        {
          title: 'Noticia T3.4',
          slug: 'noticia-t34',
          bodyHtml: '<p>Contenido</p>',
          categoryIds: [category.id],
          tagIds: [tag.id],
          publishedAt: new Date(Date.now() - 60_000).toISOString(),
        },
        actor,
      )
      expect(published.categories[0]?.slug).toBe('gestion-publica')

      const scheduled = await news.create(
        {
          title: 'Noticia programada T3.4',
          slug: 'noticia-programada-t34',
          bodyHtml: '<p>Futuro</p>',
          categoryIds: [category.id],
          tagIds: [tag.id],
          publishedAt: new Date(Date.now() + 86_400_000).toISOString(),
        },
        actor,
      )
      expect(scheduled.status).toBe('scheduled')

      const publicList = await news.listPublic({
        page: 1,
        pageSize: 100,
        q: 'Noticia T3.4',
        tag: 'actualidad',
      })
      expect(publicList.items.map((item) => item.slug)).toEqual(['noticia-t34'])

      const feed = await news.rss()
      expect(feed).toContain('noticia-t34')
      expect(feed).not.toContain('noticia-programada-t34')

      const [indexed] = await db
        .select()
        .from(schema.searchDocuments)
        .where(
          and(
            eq(schema.searchDocuments.contentId, published.id),
            eq(schema.searchDocuments.contentType, 'news'),
          ),
        )
      expect(indexed?.category).toBe('Gestión Pública')
      expect(indexed?.tags).toContain('Actualidad')

      await news.delete(published.id, actor)
      const [removed] = await db
        .select()
        .from(schema.searchDocuments)
        .where(eq(schema.searchDocuments.contentId, published.id))
      expect(removed).toBeUndefined()

      await expect(
        news.create(
          {
            title: 'Sin categoría T3.4',
            slug: 'sin-categoria-t34',
            bodyHtml: '<p>Contenido</p>',
            categoryIds: [],
          },
          actor,
        ),
      ).rejects.toThrow('al menos una categoría')
    })
  })

  it('asocia, ordena y bloquea documentos adjuntos en páginas y noticias', async () => {
    await withRollbackTransaction(async (db) => {
      const [user] = await db
        .insert(schema.users)
        .values({ name: 'Editor', email: 'editor-docs@example.test' })
        .returning({ id: schema.users.id })
      if (user === undefined) throw new Error('No se creó el usuario.')

      const { pages, news, mediaService } = services(db)
      const actor = { userId: user.id }
      const first = await insertDocumentMedia(db, 'primero.pdf')
      const second = await insertDocumentMedia(db, 'segundo.pdf')
      const publishedAt = new Date(Date.now() - 60_000).toISOString()

      const page = await pages.create(
        {
          title: 'Página con adjuntos',
          slug: 'pagina-con-adjuntos',
          section: 'institucional',
          bodyHtml: '<p>Contenido</p>',
          publishedAt,
          documents: [
            { mediaId: second.id, title: 'Segundo documento' },
            { mediaId: first.id, title: 'Primer documento' },
          ],
        },
        actor,
      )
      expect(page.documents.map((document) => document.title)).toEqual([
        'Segundo documento',
        'Primer documento',
      ])

      const publicPage = await pages.getBySlug('pagina-con-adjuntos')
      expect(publicPage.documents.map((document) => document.mediaId)).toEqual([
        second.id,
        first.id,
      ])

      await expect(mediaService.delete(first.id, actor)).rejects.toThrow('página o noticia')
      await expect(mediaService.update(first.id, { visibility: 'private' }, actor)).rejects.toThrow(
        'página o noticia',
      )

      const updatedPage = await pages.update(
        page.id,
        { documents: [{ mediaId: first.id, title: 'Único documento' }] },
        actor,
      )
      expect(updatedPage.documents).toHaveLength(1)
      await expect(mediaService.delete(second.id, actor)).resolves.toBeUndefined()

      const category = await news.createCategory({ name: 'Adjuntos' })
      const third = await insertDocumentMedia(db, 'tercero.pdf')
      const newsArticle = await news.create(
        {
          title: 'Noticia con adjuntos',
          slug: 'noticia-con-adjuntos',
          bodyHtml: '<p>Contenido</p>',
          categoryIds: [category.id],
          publishedAt,
          documents: [{ mediaId: third.id, title: 'Documento de la noticia' }],
        },
        actor,
      )
      expect(newsArticle.documents[0]?.title).toBe('Documento de la noticia')
      const publicNews = await news.getBySlug('noticia-con-adjuntos')
      expect(publicNews.documents.map((document) => document.mediaId)).toEqual([third.id])
      await expect(mediaService.delete(third.id, actor)).rejects.toThrow('página o noticia')

      await pages.update(page.id, { documents: [] }, actor)
      await expect(mediaService.delete(first.id, actor)).resolves.toBeUndefined()
    })
  })

  it('alinea la URL de páginas con las secciones reales y rechaza rutas reservadas', async () => {
    await withRollbackTransaction(async (db) => {
      const [user] = await db
        .insert(schema.users)
        .values({ name: 'Editor', email: 'editor-pages-sections@example.test' })
        .returning({ id: schema.users.id })
      if (user === undefined) throw new Error('No se creó el usuario.')

      const { pages } = services(db)
      const actor = { userId: user.id }
      const page = await pages.create(
        {
          title: 'Horarios de atención',
          slug: 'horarios-de-atencion',
          section: 'atencion-y-servicios',
          bodyHtml: '<p>Lunes a viernes.</p>',
        },
        actor,
      )
      expect(page.url).toBe('/atencion-y-servicios/horarios-de-atencion')

      await expect(
        pages.create(
          {
            title: 'Directorio duplicado',
            slug: 'directorio',
            section: 'institucional',
            bodyHtml: '<p>No permitido.</p>',
          },
          actor,
        ),
      ).rejects.toThrow('reservada por una sección')
    })
  })
})
