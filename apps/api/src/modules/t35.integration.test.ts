import { eq } from 'drizzle-orm'
import pino from 'pino'
import { describe, expect, it } from 'vitest'
import * as schema from '../db/schema/index.js'
import { withRollbackTransaction } from '../db/test/helpers.js'
import { createAuditService } from './auth/audit.js'
import { createMediaRepository } from './media/media.repository.js'
import { createMediaService } from './media/media.service.js'
import { createMenusRepository } from './menus/menus.repository.js'
import { createMenusService } from './menus/menus.service.js'
import { createSettingsRepository } from './settings/settings.repository.js'
import { createSettingsService } from './settings/settings.service.js'
import { createRedirectsRepository } from './redirects/redirects.repository.js'
import { createRedirectsService } from './redirects/redirects.service.js'
import { createEventsRepository } from './events/events.repository.js'
import { createEventsService } from './events/events.service.js'
import { createFaqsRepository } from './faqs/faqs.repository.js'
import { createFaqsService } from './faqs/faqs.service.js'
import { createGalleriesRepository } from './galleries/galleries.repository.js'
import { createGalleriesService } from './galleries/galleries.service.js'

type Db = Parameters<Parameters<typeof withRollbackTransaction>[0]>[0]

const IMAGE_ID = '01900000-0000-7000-8000-0000000000a1'

function services(db: Db) {
  const logger = pino({ level: 'silent' })
  const audit = createAuditService({ db, logger })
  const mediaService = createMediaService({
    repository: createMediaRepository(db),
    audit,
    uploadDir: '/tmp/cpgmae-t35',
  })
  return {
    menus: createMenusService({ repository: createMenusRepository(db), audit }),
    settings: createSettingsService({ repository: createSettingsRepository(db), audit }),
    redirects: createRedirectsService({ repository: createRedirectsRepository(db), audit }),
    events: createEventsService({ repository: createEventsRepository(db), mediaService, audit }),
    faqs: createFaqsService({ repository: createFaqsRepository(db), audit }),
    galleries: createGalleriesService({
      repository: createGalleriesRepository(db),
      mediaService,
      audit,
    }),
  }
}

async function seed(db: Db) {
  const [user] = await db
    .insert(schema.users)
    .values({ name: 'Editor T3.5', email: 'editor-t35@example.test' })
    .returning({ id: schema.users.id })
  if (user === undefined) throw new Error('No se creó el usuario.')
  await db.insert(schema.media).values({
    id: IMAGE_ID,
    storageKey: 'fixtures/t35.jpg',
    originalName: 't35.jpg',
    mimeType: 'image/jpeg',
    extension: 'jpg',
    sizeBytes: 1024,
    checksumSha256: 'e'.repeat(64),
    kind: 'image',
    visibility: 'private',
    altText: 'Imagen T3.5',
  })
  return { userId: user.id }
}

describe('menús, configuración, redirecciones, eventos, FAQ y galerías', () => {
  it('gestiona menús con jerarquía, orden y protecciones', async () => {
    await withRollbackTransaction(async (db) => {
      const { userId } = await seed(db)
      const { menus } = services(db)
      const actor = { userId }

      const menu = await menus.create(
        { name: 'Principal T3.5', slug: 'principal-t35', location: 'header' },
        actor,
      )
      const parent = await menus.createItem(
        menu.id,
        {
          label: 'Inicio',
          linkType: 'internal',
          url: '/',
          target: '_self',
          position: 0,
          visible: true,
        },
        actor,
      )
      await menus.createItem(
        menu.id,
        {
          parentId: parent.id,
          label: 'Noticias',
          linkType: 'internal',
          url: '/noticias',
          target: '_self',
          position: 1,
          visible: true,
        },
        actor,
      )
      const publicMenu = await menus.getPublicByLocation('header')
      expect(publicMenu.tree[0]?.children[0]?.label).toBe('Noticias')
      await expect(menus.delete(menu.id, actor)).rejects.toThrow('ítems')

      const other = await menus.create(
        { name: 'Otro T3.5', slug: 'otro-t35', location: 'footer' },
        actor,
      )
      const otherItem = await menus.createItem(
        other.id,
        {
          label: 'Contacto',
          linkType: 'internal',
          url: '/atencion-y-servicios',
          target: '_self',
          position: 0,
          visible: true,
        },
        actor,
      )
      await expect(
        menus.updateItem(menu.id, parent.id, { parentId: otherItem.id }, actor),
      ).rejects.toThrow('mismo menú')

      await expect(
        menus.reorderItems(menu.id, { items: [{ id: parent.id, position: 5 }] }, actor),
      ).resolves.toMatchObject({ id: menu.id })

      await expect(
        menus.createItem(
          menu.id,
          {
            label: 'Inválido',
            linkType: 'internal',
            url: '/ruta-inexistente',
            target: '_self',
            position: 9,
            visible: true,
          },
          actor,
        ),
      ).rejects.toThrow('registro')
    })
  })

  it('valida configuración pública y tipos de valor', async () => {
    await withRollbackTransaction(async (db) => {
      const { userId } = await seed(db)
      const { settings } = services(db)
      const actor = { userId }

      const publicSettings = await settings.getPublic()
      expect(publicSettings['site.name']).toBeDefined()
      expect(publicSettings['site.maintenance.enabled']).toBeUndefined()

      await expect(
        settings.update('site.name', { value: 'CPGMAE T3.5' }, actor),
      ).resolves.toMatchObject({ value: 'CPGMAE T3.5' })
      await expect(
        settings.update('site.maintenance.enabled', { value: 'si' }, actor),
      ).rejects.toThrow('tipo')
      await expect(settings.delete('site.name')).rejects.toThrow('esenciales')
    })
  })

  it('crea redirecciones y rechaza autorreferencias y ciclos', async () => {
    await withRollbackTransaction(async (db) => {
      const { userId } = await seed(db)
      const { redirects } = services(db)
      const actor = { userId }

      await expect(
        redirects.create({ fromPath: '/inicio-t35', toPath: '/', statusCode: 301 }, actor),
      ).resolves.toMatchObject({ fromPath: '/inicio-t35' })
      await expect(
        redirects.create({ fromPath: '/a-t35', toPath: '/a-t35', statusCode: 301 }, actor),
      ).rejects.toThrow('sí misma')
      await redirects.create({ fromPath: '/a-t35', toPath: '/b-t35', statusCode: 301 }, actor)
      await expect(
        redirects.create({ fromPath: '/b-t35', toPath: '/a-t35', statusCode: 301 }, actor),
      ).rejects.toThrow('ciclo')

      const [registered] = await db
        .select()
        .from(schema.urlRegistry)
        .where(eq(schema.urlRegistry.url, '/inicio-t35'))
      expect(registered?.kind).toBe('redirect')
    })
  })

  it('gestiona eventos, lista pasados y sincroniza búsqueda', async () => {
    await withRollbackTransaction(async (db) => {
      const { userId } = await seed(db)
      const { events } = services(db)
      const actor = { userId }

      const event = await events.create(
        {
          title: 'Evento T3.5',
          slug: 'evento-t35',
          descriptionHtml: '<p>Evento de prueba</p>',
          startAt: '2099-01-01T12:00:00.000Z',
          endAt: '2099-01-01T14:00:00.000Z',
          allDay: false,
          coverMediaId: IMAGE_ID,
        },
        actor,
      )
      expect(event.url).toBe('/eventos/evento-t35')
      await events.create(
        {
          title: 'Evento pasado T3.5',
          slug: 'evento-pasado-t35',
          startAt: '2020-01-01T12:00:00.000Z',
          endAt: '2020-01-01T14:00:00.000Z',
          allDay: false,
        },
        actor,
      )
      const past = await events.listPublic({ page: 1, pageSize: 20, period: 'past' })
      expect(past.items.map((item) => item.slug)).toEqual(['evento-pasado-t35'])
      await expect(events.getBySlug('evento-t35')).resolves.toMatchObject({ id: event.id })
      await expect(
        events.create(
          {
            title: 'Inválido T3.5',
            slug: 'evento-invalido-t35',
            startAt: '2099-01-01T12:00:00.000Z',
            endAt: '2099-01-01T10:00:00.000Z',
            allDay: false,
          },
          actor,
        ),
      ).rejects.toThrow('anterior')

      const [search] = await db
        .select()
        .from(schema.searchDocuments)
        .where(eq(schema.searchDocuments.contentId, event.id))
      expect(search?.contentType).toBe('event')
      const [registry] = await db
        .select()
        .from(schema.urlRegistry)
        .where(eq(schema.urlRegistry.url, '/eventos/evento-t35'))
      expect(registry?.contentType).toBe('event')

      await events.delete(event.id, actor)
      const [deletedSearch] = await db
        .select()
        .from(schema.searchDocuments)
        .where(eq(schema.searchDocuments.contentId, event.id))
      expect(deletedSearch).toBeUndefined()
      await expect(events.restore(event.id, actor)).resolves.toMatchObject({ id: event.id })
    })
  })

  it('crea FAQ con posición automática y lista por categoría', async () => {
    await withRollbackTransaction(async (db) => {
      const { userId } = await seed(db)
      const { faqs } = services(db)
      const actor = { userId }

      const first = await faqs.create(
        {
          question: '¿Cómo radicar una PQRSD?',
          answerHtml: '<p>Por el portal.</p>',
          category: 'PQRSD T3.5',
        },
        actor,
      )
      const second = await faqs.create(
        {
          question: '¿Cuál es el plazo?',
          answerHtml: '<p>Quince días.</p>',
          category: 'PQRSD T3.5',
        },
        actor,
      )
      expect(first.position).toBe(0)
      expect(second.position).toBe(1)
      const list = await faqs.listPublic({ page: 1, pageSize: 20, category: 'PQRSD T3.5' })
      expect(list.items.map((item) => item.position)).toEqual([0, 1])

      const [search] = await db
        .select()
        .from(schema.searchDocuments)
        .where(eq(schema.searchDocuments.contentId, first.id))
      expect(search?.contentType).toBe('faq')
      await expect(
        faqs.create(
          { question: 'Vacía', answerHtml: '<script>x</script>', category: 'PQRSD T3.5' },
          actor,
        ),
      ).rejects.toThrow('vacía')
    })
  })

  it('gestiona galerías, elementos y restauración', async () => {
    await withRollbackTransaction(async (db) => {
      const { userId } = await seed(db)
      const { galleries } = services(db)
      const actor = { userId }

      const gallery = await galleries.create(
        {
          title: 'Galería T3.5',
          slug: 'galeria-t35',
          description: 'Galería de prueba',
          coverMediaId: IMAGE_ID,
        },
        actor,
      )
      const item = await galleries.addItem(
        gallery.id,
        { mediaId: IMAGE_ID, altText: 'Imagen de la galería' },
        actor,
      )
      expect(item.position).toBe(0)
      await expect(
        galleries.addItem(gallery.id, { mediaId: IMAGE_ID, altText: ' ' }, actor),
      ).rejects.toThrow('alternativo')

      const publicGallery = await galleries.getBySlug('galeria-t35')
      expect(publicGallery.items).toHaveLength(1)
      const [search] = await db
        .select()
        .from(schema.searchDocuments)
        .where(eq(schema.searchDocuments.contentId, gallery.id))
      expect(search?.contentType).toBe('gallery')

      await galleries.delete(gallery.id, actor)
      await expect(galleries.getBySlug('galeria-t35')).rejects.toThrow('No se encontró')
      await expect(galleries.restore(gallery.id, actor)).resolves.toMatchObject({ id: gallery.id })
      await expect(galleries.removeItem(gallery.id, item.id, actor)).resolves.toBeUndefined()
    })
  })
})
