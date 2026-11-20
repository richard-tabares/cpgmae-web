import type * as schema from '../../schema/index.js'
import { fixtureIds as ids } from './ids.js'

export const USER_FIXTURE: typeof schema.users.$inferInsert = {
  id: ids.user,
  name: 'Administrador de desarrollo',
  email: 'fixture-admin@example.test',
  emailVerified: true,
}

export const MEDIA_FIXTURES: (typeof schema.media.$inferInsert)[] = [
  {
    id: ids.media.hero,
    storageKey: 'fixtures/hero.jpg',
    originalName: 'hero.jpg',
    mimeType: 'image/jpeg',
    extension: 'jpg',
    sizeBytes: 102_400,
    checksumSha256: 'a'.repeat(64),
    kind: 'image',
    width: 1600,
    height: 900,
    altText: 'Fachada de la entidad',
    caption: 'Sede principal',
    credit: 'CPGMAE',
  },
  {
    id: ids.media.gallery,
    storageKey: 'fixtures/gallery-1.jpg',
    originalName: 'gallery-1.jpg',
    mimeType: 'image/jpeg',
    extension: 'jpg',
    sizeBytes: 204_800,
    checksumSha256: 'b'.repeat(64),
    kind: 'image',
    width: 1200,
    height: 800,
    altText: 'Jornada de atención a la ciudadanía',
    caption: 'Jornada de atención',
    credit: 'CPGMAE',
  },
  {
    id: ids.media.documentV1,
    storageKey: 'fixtures/informe-2026-v1.pdf',
    originalName: 'informe-2026-v1.pdf',
    mimeType: 'application/pdf',
    extension: 'pdf',
    sizeBytes: 512_000,
    checksumSha256: 'c'.repeat(64),
    kind: 'document',
    altText: null,
    caption: null,
    credit: null,
  },
  {
    id: ids.media.documentV2,
    storageKey: 'fixtures/informe-2026-v2.pdf',
    originalName: 'informe-2026-v2.pdf',
    mimeType: 'application/pdf',
    extension: 'pdf',
    sizeBytes: 524_288,
    checksumSha256: 'd'.repeat(64),
    kind: 'document',
    altText: null,
    caption: null,
    credit: null,
  },
]

export const PAGE_FIXTURES: (typeof schema.pages.$inferInsert)[] = [
  {
    id: ids.pageAbout,
    title: 'Quiénes somos',
    slug: 'quienes-somos',
    section: 'institucional',
    excerpt: 'Conoce la misión, la visión y la estructura de la entidad.',
    bodyHtml: '<p>La entidad promueve el desarrollo institucional del país.</p>',
    bodyText: 'La entidad promueve el desarrollo institucional del país.',
    metaTitle: 'Quiénes somos | CPGMAE',
    metaDescription: 'Conoce la misión y la visión de la entidad.',
    publishedAt: new Date('2026-01-10T12:00:00.000Z'),
  },
  {
    id: ids.pageTransparency,
    title: 'Transparencia',
    slug: 'transparencia',
    section: 'transparencia',
    excerpt: 'Información pública obligatoria de la entidad.',
    bodyHtml: '<p>Consulta las diez secciones de transparencia.</p>',
    bodyText: 'Consulta las diez secciones de transparencia.',
    metaTitle: 'Transparencia | CPGMAE',
    metaDescription: 'Información pública obligatoria.',
    publishedAt: new Date('2026-01-10T12:00:00.000Z'),
  },
]

export const NEWS_FIXTURES: (typeof schema.news.$inferInsert)[] = [
  {
    id: ids.news[0],
    title: 'Nueva convocatoria institucional',
    slug: 'nueva-convocatoria-institucional',
    excerpt: 'La entidad abre una convocatoria para fortalecer sus programas.',
    bodyHtml: '<p>La convocatoria estará abierta durante el primer trimestre.</p>',
    bodyText: 'La convocatoria estará abierta durante el primer trimestre.',
    coverMediaId: ids.media.hero,
    author: 'Equipo de comunicaciones',
    source: 'CPGMAE',
    isFeatured: true,
    publishedAt: new Date('2026-02-01T12:00:00.000Z'),
  },
  {
    id: ids.news[1],
    title: 'Rendición de cuentas 2026',
    slug: 'rendicion-de-cuentas-2026',
    excerpt: 'Conoce los resultados de la rendición de cuentas.',
    bodyHtml: '<p>La entidad publicó los resultados de la rendición de cuentas.</p>',
    bodyText: 'La entidad publicó los resultados de la rendición de cuentas.',
    author: 'Equipo de planeación',
    source: 'CPGMAE',
    isFeatured: false,
    publishedAt: new Date('2026-02-15T12:00:00.000Z'),
  },
]

export const NEWS_CATEGORY_FIXTURES: (typeof schema.newsCategories.$inferInsert)[] = [
  { id: ids.categories[0], name: 'Noticias', slug: 'noticias' },
  { id: ids.categories[1], name: 'Convocatorias', slug: 'convocatorias' },
]

export const NEWS_TAG_FIXTURES: (typeof schema.newsTags.$inferInsert)[] = [
  { id: ids.tags[0], name: 'CPGMAE', slug: 'cpgmae' },
  { id: ids.tags[1], name: 'Comunidad', slug: 'comunidad' },
]

export const NEWS_CATEGORY_LINK_FIXTURES: (typeof schema.newsCategoryLinks.$inferInsert)[] = [
  { newsId: ids.news[0], categoryId: ids.categories[0] },
  { newsId: ids.news[0], categoryId: ids.categories[1] },
  { newsId: ids.news[1], categoryId: ids.categories[0] },
]

export const NEWS_TAG_LINK_FIXTURES: (typeof schema.newsTagLinks.$inferInsert)[] = [
  { newsId: ids.news[0], tagId: ids.tags[0] },
  { newsId: ids.news[0], tagId: ids.tags[1] },
  { newsId: ids.news[1], tagId: ids.tags[0] },
]

export const DOCUMENT_FIXTURES: (typeof schema.documents.$inferInsert)[] = [
  {
    id: ids.document,
    title: 'Informe de gestión 2026',
    slug: 'informe-de-gestion-2026',
    description: 'Informe de gestión correspondiente a la vigencia 2026.',
    documentType: 'informe',
    publicationDate: '2026-01-15',
    source: 'CPGMAE',
    author: 'Equipo de planeación',
    mediaId: ids.media.documentV2,
    checksumSha256: 'd'.repeat(64),
    currentVersion: 2,
  },
]

export const DOCUMENT_VERSION_FIXTURES: (typeof schema.documentVersions.$inferInsert)[] = [
  {
    id: ids.documentVersions[0],
    documentId: ids.document,
    version: 1,
    mediaId: ids.media.documentV1,
    checksumSha256: 'c'.repeat(64),
    notes: 'Versión inicial',
    publishedAt: new Date('2026-01-15T12:00:00.000Z'),
  },
  {
    id: ids.documentVersions[1],
    documentId: ids.document,
    version: 2,
    mediaId: ids.media.documentV2,
    checksumSha256: 'd'.repeat(64),
    notes: 'Actualización de cifras',
    publishedAt: new Date('2026-02-20T12:00:00.000Z'),
  },
]

export const GALLERY_FIXTURES: (typeof schema.galleries.$inferInsert)[] = [
  {
    id: ids.gallery,
    title: 'Galería institucional',
    slug: 'galeria-institucional',
    description: 'Momentos destacados de la entidad.',
    coverMediaId: ids.media.hero,
  },
]

export const GALLERY_ITEM_FIXTURES: (typeof schema.galleryItems.$inferInsert)[] = [
  {
    id: ids.galleryItems[0],
    galleryId: ids.gallery,
    mediaId: ids.media.hero,
    altText: 'Fachada de la entidad',
    caption: 'Sede principal',
    credit: 'CPGMAE',
    position: 0,
  },
  {
    id: ids.galleryItems[1],
    galleryId: ids.gallery,
    mediaId: ids.media.gallery,
    altText: 'Jornada de atención a la ciudadanía',
    caption: 'Jornada de atención',
    credit: 'CPGMAE',
    position: 1,
  },
]

export const MENU_FIXTURES: (typeof schema.menus.$inferInsert)[] = [
  { id: ids.menu, name: 'Menú principal', slug: 'principal', location: 'header' },
]

export const MENU_ITEM_FIXTURES: (typeof schema.menuItems.$inferInsert)[] = [
  {
    id: ids.menuItems[0],
    menuId: ids.menu,
    parentId: null,
    label: 'Inicio',
    linkType: 'internal',
    url: '/',
    target: '_self',
    position: 0,
    visible: true,
  },
  {
    id: ids.menuItems[1],
    menuId: ids.menu,
    parentId: null,
    label: 'Transparencia',
    linkType: 'internal',
    url: '/transparencia',
    target: '_self',
    position: 1,
    visible: true,
  },
]

export const REDIRECT_FIXTURES: (typeof schema.redirects.$inferInsert)[] = [
  {
    id: ids.redirect,
    fromPath: '/inicio',
    toPath: '/',
    statusCode: 301,
    reason: 'Redirección de la portada anterior',
  },
]

export const EVENT_FIXTURES: (typeof schema.events.$inferInsert)[] = [
  {
    id: ids.event,
    title: 'Jornada de atención a la ciudadanía',
    slug: 'jornada-de-atencion',
    descriptionHtml: '<p>Atención presencial y virtual.</p>',
    descriptionText: 'Atención presencial y virtual.',
    startAt: new Date('2026-03-10T13:00:00.000Z'),
    endAt: new Date('2026-03-10T18:00:00.000Z'),
    allDay: false,
    location: 'Sede principal',
    virtualUrl: 'https://example.test/jornada',
    coverMediaId: ids.media.gallery,
  },
]

export const FAQ_FIXTURES: (typeof schema.faqs.$inferInsert)[] = [
  {
    id: ids.faqs[0],
    question: '¿Cómo radicar una PQRSD?',
    answerHtml: '<p>Ingresa al formulario de PQRSD y completa los campos obligatorios.</p>',
    answerText: 'Ingresa al formulario de PQRSD y completa los campos obligatorios.',
    category: 'PQRSD',
    position: 0,
  },
  {
    id: ids.faqs[1],
    question: '¿Cómo consultar el estado de una PQRSD?',
    answerHtml: '<p>Usa el número de radicado y el código de consulta.</p>',
    answerText: 'Usa el número de radicado y el código de consulta.',
    category: 'PQRSD',
    position: 1,
  },
]
