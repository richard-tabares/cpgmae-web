import { describe, expect, it } from 'vitest'
import { booleanQuerySchema, slugSchema } from './shared.js'
import { createPageSchema, pageSectionSchema } from './pages.js'
import { createNewsSchema } from './news.js'
import { createMenuItemSchema, menuLocationSchema, reorderMenuItemsSchema } from './menus.js'
import { SETTING_KEYS, SETTING_VALUE_SCHEMAS, updateSettingSchema } from './settings.js'
import { createRedirectSchema } from './redirects.js'
import { createEventSchema } from './events.js'
import { createFaqSchema } from './faqs.js'
import { createGalleryItemSchema } from './galleries.js'
import {
  createDirectoryEntrySchema,
  reorderDirectoryEntriesSchema,
  updateDirectoryEntrySchema,
} from './directories.js'

const categoryId = '223e4567-e89b-42d3-a456-426614174000'

describe('contratos de contenido', () => {
  it('normaliza booleanos de query y valida slugs', () => {
    expect(booleanQuerySchema.parse('true')).toBe(true)
    expect(booleanQuerySchema.parse('false')).toBe(false)
    expect(booleanQuerySchema.parse(undefined)).toBeUndefined()
    expect(slugSchema.parse('noticia-2026')).toBe('noticia-2026')
    expect(() => slugSchema.parse('Noticia 2026')).toThrow()
  })

  it('valida secciones y páginas', () => {
    expect(pageSectionSchema.parse('transparencia')).toBe('transparencia')
    expect(pageSectionSchema.parse('atencion-y-servicios')).toBe('atencion-y-servicios')
    expect(pageSectionSchema.parse('planes-y-proyectos')).toBe('planes-y-proyectos')
    expect(() => pageSectionSchema.parse('atencion')).toThrow()
    expect(() => pageSectionSchema.parse('planes')).toThrow()
    expect(() => pageSectionSchema.parse('otra-seccion')).toThrow()
    expect(
      createPageSchema.parse({
        title: 'Página',
        slug: 'pagina',
        section: 'otra',
        bodyHtml: '<p>Contenido</p>',
      }),
    ).toMatchObject({ section: 'otra' })
  })

  it('exige al menos una categoría en noticias', () => {
    expect(
      createNewsSchema.parse({
        title: 'Noticia',
        slug: 'noticia',
        bodyHtml: '<p>Contenido</p>',
        categoryIds: [categoryId],
      }),
    ).toMatchObject({ categoryIds: [categoryId] })
    expect(() =>
      createNewsSchema.parse({
        title: 'Noticia',
        slug: 'noticia',
        bodyHtml: '<p>Contenido</p>',
        categoryIds: [],
      }),
    ).toThrow()
  })

  it('valida imágenes de noticias sin duplicados y con máximo 50', () => {
    const image = { mediaId: categoryId }
    const news = createNewsSchema.parse({
      title: 'Noticia',
      slug: 'noticia',
      bodyHtml: '<p>Contenido</p>',
      categoryIds: [categoryId],
      images: [image],
    })
    expect(news.images).toEqual([image])
    expect(() =>
      createNewsSchema.parse({
        title: 'Noticia',
        slug: 'noticia',
        bodyHtml: '<p>Contenido</p>',
        categoryIds: [categoryId],
        images: [image, image],
      }),
    ).toThrow('dos veces')
    expect(() =>
      createNewsSchema.parse({
        title: 'Noticia',
        slug: 'noticia',
        bodyHtml: '<p>Contenido</p>',
        categoryIds: [categoryId],
        images: Array.from({ length: 51 }, (_item, index) => ({
          mediaId: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
        })),
      }),
    ).toThrow('50')
  })

  it('valida documentos adjuntos en páginas y noticias', () => {
    const document = { mediaId: categoryId, title: 'Informe anual' }
    const page = createPageSchema.parse({
      title: 'Página',
      slug: 'pagina',
      section: 'otra',
      bodyHtml: '<p>Contenido</p>',
      documents: [document],
    })
    expect(page.documents).toEqual([document])

    const news = createNewsSchema.parse({
      title: 'Noticia',
      slug: 'noticia',
      bodyHtml: '<p>Contenido</p>',
      categoryIds: [categoryId],
      documents: [document],
    })
    expect(news.documents).toEqual([document])

    expect(() =>
      createPageSchema.parse({
        title: 'Página',
        slug: 'pagina',
        section: 'otra',
        bodyHtml: '<p>Contenido</p>',
        documents: [{ mediaId: categoryId, title: ' ' }],
      }),
    ).toThrow()
    expect(() =>
      createPageSchema.parse({
        title: 'Página',
        slug: 'pagina',
        section: 'otra',
        bodyHtml: '<p>Contenido</p>',
        documents: [document, document],
      }),
    ).toThrow('dos veces')
    expect(() =>
      createPageSchema.parse({
        title: 'Página',
        slug: 'pagina',
        section: 'otra',
        bodyHtml: '<p>Contenido</p>',
        documents: Array.from({ length: 21 }, (_item, index) => ({
          mediaId: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
          title: `Documento ${index}`,
        })),
      }),
    ).toThrow('20')
  })

  it('valida menús, orden y configuración conocida', () => {
    expect(menuLocationSchema.parse('header')).toBe('header')
    expect(() => menuLocationSchema.parse('top')).toThrow()
    expect(
      createMenuItemSchema.parse({
        label: 'Inicio',
        linkType: 'internal',
        url: '/',
      }),
    ).toMatchObject({ target: '_self', position: 0, visible: true })
    expect(
      reorderMenuItemsSchema.parse({ items: [{ id: categoryId, position: 1 }] }),
    ).toMatchObject({ items: [{ position: 1 }] })
    expect(SETTING_KEYS).toContain('site.name')
    expect(updateSettingSchema.parse({ value: true })).toEqual({ value: true })
    expect(() => updateSettingSchema.parse({})).toThrow()
  })

  it('valida las URL de redes sociales por campo', () => {
    const socialLinksSchema = SETTING_VALUE_SCHEMAS['site.social.links']
    const empty = {
      facebook: '',
      instagram: '',
      linkedin: '',
      youtube: '',
      twitter: '',
    }
    expect(socialLinksSchema.parse(empty)).toEqual(empty)
    expect(
      socialLinksSchema.parse({
        ...empty,
        facebook: 'https://www.facebook.com/cpgmae',
        twitter: 'https://x.com/cpgmae',
      }),
    ).toMatchObject({
      facebook: 'https://www.facebook.com/cpgmae',
      twitter: 'https://x.com/cpgmae',
    })
    expect(() => socialLinksSchema.parse({ ...empty, instagram: 'no-es-url' })).toThrow()
    expect(() =>
      socialLinksSchema.parse({ ...empty, youtube: 'ftp://youtube.com/cpgmae' }),
    ).toThrow()
    expect(() =>
      socialLinksSchema.parse({ ...empty, tiktok: 'https://tiktok.com/@cpgmae' }),
    ).toThrow()
  })

  it('valida redirecciones, eventos, FAQ y galerías auxiliares', () => {
    expect(createRedirectSchema.parse({ fromPath: '/inicio', toPath: '/' })).toMatchObject({
      statusCode: 301,
    })
    expect(() => createRedirectSchema.parse({ fromPath: 'inicio', toPath: '/' })).toThrow()
    expect(() =>
      createRedirectSchema.parse({ fromPath: '/inicio', toPath: 'ftp://example.test' }),
    ).toThrow()
    expect(
      createEventSchema.parse({
        title: 'Evento',
        slug: 'evento',
        startAt: '2099-01-01T12:00:00.000Z',
      }),
    ).toMatchObject({ allDay: false })
    expect(() =>
      createEventSchema.parse({
        title: 'Evento',
        slug: 'evento',
        startAt: '2099-01-01T12:00:00.000Z',
        virtualUrl: 'javascript:alert(1)',
      }),
    ).toThrow()
    expect(
      createFaqSchema.parse({ question: '¿?', answerHtml: '<p>R</p>', category: 'General' }),
    ).toMatchObject({ category: 'General' })
    expect(() =>
      createGalleryItemSchema.parse({
        mediaId: categoryId,
        altText: ' ',
      }),
    ).toThrow()
  })

  it('valida los datos del directorio institucional', () => {
    const valid = createDirectoryEntrySchema.parse({
      dependency: '  Secretaría General  ',
      name: 'Ana Pérez',
      address: 'Calle 1 # 2-3',
      phone: '+57 (601) 555-0101',
      email: 'ana@example.test',
    })
    expect(valid).toMatchObject({
      dependency: 'Secretaría General',
      name: 'Ana Pérez',
    })
    const withoutAddress = createDirectoryEntrySchema.parse({
      dependency: 'Secretaría General',
      name: 'Ana Pérez',
      phone: '5550101',
      email: 'ana@example.test',
    })
    expect(withoutAddress.address).toBeUndefined()
    expect(() =>
      createDirectoryEntrySchema.parse({
        dependency: 'Secretaría General',
        name: 'Ana Pérez',
        phone: 'abc',
        email: 'ana@example.test',
      }),
    ).toThrow('teléfono')
    expect(() =>
      createDirectoryEntrySchema.parse({
        dependency: 'Secretaría General',
        name: 'Ana Pérez',
        phone: '5550101',
        email: 'no-es-correo',
      }),
    ).toThrow('correo')
    expect(updateDirectoryEntrySchema.parse({ address: null })).toMatchObject({ address: null })
    expect(
      reorderDirectoryEntriesSchema.parse({ items: [{ id: categoryId, position: 2 }] }),
    ).toMatchObject({ items: [{ position: 2 }] })
  })
})
