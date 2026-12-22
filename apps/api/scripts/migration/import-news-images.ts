import { existsSync, statSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { and, asc, eq, isNull } from 'drizzle-orm'
import { loadEnv } from '../../src/config/env.js'
import { loadEnvFile } from '../../src/config/env-file.js'
import { createDatabase } from '../../src/db/client.js'
import * as schema from '../../src/db/schema/index.js'
import { createLogger } from '../../src/lib/logger.js'
import { createAuditService } from '../../src/modules/auth/audit.js'
import { createMediaRepository } from '../../src/modules/media/media.repository.js'
import { createMediaService } from '../../src/modules/media/media.service.js'
import { ensureUploadDir } from '../../src/storage/upload-dir.js'

const REPO_ROOT = resolve(fileURLToPath(new URL('../../../../', import.meta.url)))
const DEFAULT_INVENTORY_DIR = resolve(REPO_ROOT, '.specs/fase-0/T0.2-inventario')
const DEFAULT_LEGACY_DIR = resolve(REPO_ROOT, 'web-legacy')
const DEFAULT_MANIFEST_PATH = resolve(REPO_ROOT, 'var/migration/news-images-manifest.json')
const DEFAULT_RELATIONS_PATH = resolve(REPO_ROOT, 'var/migration/noticias-imagenes.csv')
const DEFAULT_IMAGES_PATH = resolve(REPO_ROOT, 'var/migration/imagenes-noticias.csv')
const ALT_NOTE =
  'Texto alternativo provisional generado desde el contexto de la noticia; requiere revisión editorial.'

type Tuple = (string | null)[]
type CsvRow = Record<string, string>
type Role = 'portada' | 'cuerpo' | 'galeria' | 'carrusel' | 'slider'
type ImageStatus = 'pending' | 'imported' | 'failed'

type MediaRecord = {
  id: string
  wpId: string
  title: string
  localPath: string
  mimeType: string
  sizeBytes: number
  legacyChecksum: string
  url: string
}

type NewsCsvRow = {
  wpId: string
  slug: string
  title: string
  publishedAt: string
}

type NewsPostContent = {
  content: string
  title: string
}

type NewsRelation = {
  wpId: string
  title: string
  slug: string
  publishedAt: string
  cover: string | null
  body: string[]
  gallery: string[]
  carousel: string[]
  slider: string[]
  edgeCount: number
}

type ImageEntry = {
  legacyMediaId: string
  attachmentWpId: string
  originalName: string
  localPath: string
  legacyTitle: string
  mimeType: string
  sizeBytes: number
  legacyChecksum: string
  legacyAlt: string | null
  proposedAlt: string
  altSource: 'legacy' | 'propuesta'
  primaryNewsId: string
  primaryNewsTitle: string
  newsIds: string[]
  rolesByNews: Record<string, Role[]>
  status: ImageStatus
  mediaId: string | null
  storageKey: string | null
  visibility: string | null
  error: string | null
  importedAt: string | null
}

type Manifest = {
  version: 1
  generatedAt: string
  inventoryDir: string
  legacyDir: string
  totals: {
    news: number
    uniqueImages: number
    relations: number
    roleOccurrences: number
    withCover: number
    withoutCover: number
    withoutImages: number
    legacyAlt: number
    proposedAlt: number
    sharedImages: number
    missingFiles: number
    unresolvedReferences: number
  }
  news: Record<string, NewsRelation>
  images: Record<string, ImageEntry>
  unresolved: string[]
  missingFiles: string[]
}

type CliOptions = {
  apply: boolean
  limit: number | undefined
  inventoryDir: string
  legacyDir: string
  manifestPath: string
  relationsPath: string
  imagesPath: string
}

type ExistingManifest = {
  images?: Record<string, Partial<ImageEntry>>
}

function parseArgs(argv: string[]): CliOptions {
  const valueFor = (flag: string): string | undefined => {
    const withEquals = argv.find((arg) => arg.startsWith(`${flag}=`))
    if (withEquals !== undefined) return withEquals.slice(flag.length + 1)
    const index = argv.indexOf(flag)
    return index >= 0 ? argv[index + 1] : undefined
  }
  const rawLimit = valueFor('--limit')
  const limit = rawLimit === undefined ? undefined : Number(rawLimit)
  return {
    apply: argv.includes('--apply'),
    limit: limit !== undefined && Number.isInteger(limit) && limit > 0 ? limit : undefined,
    inventoryDir: resolve(REPO_ROOT, valueFor('--inventory') ?? DEFAULT_INVENTORY_DIR),
    legacyDir: resolve(REPO_ROOT, valueFor('--legacy') ?? DEFAULT_LEGACY_DIR),
    manifestPath: resolve(REPO_ROOT, valueFor('--manifest') ?? DEFAULT_MANIFEST_PATH),
    relationsPath: resolve(REPO_ROOT, valueFor('--relations') ?? DEFAULT_RELATIONS_PATH),
    imagesPath: resolve(REPO_ROOT, valueFor('--images') ?? DEFAULT_IMAGES_PATH),
  }
}

function parseCsv(input: string): CsvRow[] {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  for (let index = 0; index < text.length; index += 1) {
    const char = text.charAt(index)
    if (quoted) {
      if (char === '"') {
        if (text.charAt(index + 1) === '"') {
          cell += '"'
          index += 1
        } else {
          quoted = false
        }
      } else {
        cell += char
      }
      continue
    }
    if (char === '"') {
      quoted = true
      continue
    }
    if (char === ',') {
      row.push(cell)
      cell = ''
      continue
    }
    if (char === '\n' || char === '\r') {
      if (char === '\r' && text.charAt(index + 1) === '\n') index += 1
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
      continue
    }
    cell += char
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }

  const header = rows.shift() ?? []
  return rows
    .filter((values) => values.some((value) => value.length > 0))
    .map((values) => {
      const result: CsvRow = {}
      header.forEach((key, index) => {
        result[key.trim()] = values[index] ?? ''
      })
      return result
    })
}

function field(row: CsvRow, key: string): string {
  return (row[key] ?? '').trim()
}

function parseTuples(input: string): Tuple[] {
  const tuples: Tuple[] = []
  let index = 0

  while (index < input.length) {
    if (input.charAt(index) !== '(') {
      index += 1
      continue
    }
    index += 1
    const values: Tuple = []
    let quoted = false
    let buffer = ''

    while (index < input.length) {
      const char = input.charAt(index)
      if (!quoted) {
        if (char === "'") {
          quoted = true
          buffer = ''
          index += 1
          continue
        }
        if (
          char === ',' ||
          char === '(' ||
          char === ' ' ||
          char === '\n' ||
          char === '\r' ||
          char === '\t'
        ) {
          index += 1
          continue
        }
        if (char === ')') {
          tuples.push(values)
          index += 1
          break
        }
        let end = index
        while (end < input.length && input.charAt(end) !== ',' && input.charAt(end) !== ')') {
          end += 1
        }
        const token = input.slice(index, end).trim()
        values.push(token.toUpperCase() === 'NULL' ? null : token)
        index = end
        if (input.charAt(index) === ')') {
          tuples.push(values)
          index += 1
          break
        }
        if (input.charAt(index) === ',') index += 1
        continue
      }

      if (char === '\\' && index + 1 < input.length) {
        const escaped = input.charAt(index + 1)
        const escapes: Record<string, string> = {
          n: '\n',
          r: '\r',
          t: '\t',
          '0': '\0',
          Z: '\x1a',
          "'": "'",
          '"': '"',
          '\\': '\\',
        }
        buffer += escapes[escaped] ?? escaped
        index += 2
        continue
      }
      if (char === "'") {
        if (input.charAt(index + 1) === "'") {
          buffer += "'"
          index += 2
          continue
        }
        values.push(buffer)
        quoted = false
        index += 1
        continue
      }
      buffer += char
      index += 1
    }
  }

  return tuples
}

function extractInsertStatements(sql: string, table: string): string[] {
  const prefix = `INSERT INTO \`${table}\``
  const statements: string[] = []
  let buffer: string[] | null = null

  for (const line of sql.split('\n')) {
    if (buffer === null) {
      if (!line.startsWith(prefix)) continue
      buffer = [line]
    } else {
      buffer.push(line)
    }
    if (buffer[buffer.length - 1]?.trimEnd().endsWith(';')) {
      statements.push(buffer.join('\n'))
      buffer = null
    }
  }

  return statements
}

function rowsForTable(sql: string, table: string): Tuple[] {
  const rows: Tuple[] = []
  for (const statement of extractInsertStatements(sql, table)) {
    const match = /VALUES\s*/i.exec(statement)
    if (match === null) continue
    rows.push(...parseTuples(statement.slice(match.index + match[0].length)))
  }
  return rows
}

function normalizeUploadPath(raw: string): string {
  const stripped = raw.trim().replace(/^(?:https?:)?\/\/[^/]+/i, '')
  return stripped.startsWith('/') ? stripped : `/${stripped}`
}

function pathVariants(raw: string): string[] {
  const variants = new Set<string>()
  const normalized = normalizeUploadPath(raw)
  const add = (value: string) => {
    const withSlash = value.startsWith('/') ? value : `/${value}`
    variants.add(withSlash)
    try {
      variants.add(decodeURI(withSlash))
    } catch {
      return
    }
  }
  add(normalized)
  for (const value of [...variants]) {
    add(value.replace(/-\d+x\d+(?=\.[a-zA-Z0-9]+$)/, ''))
  }
  return [...variants]
}

function truncate(value: string, max: number): string {
  const normalized = value.replaceAll(/\s+/g, ' ').trim()
  return normalized.length <= max ? normalized : `${normalized.slice(0, max - 1).trimEnd()}…`
}

function proposedAlt(mediaTitle: string, newsTitle: string): string {
  const title = mediaTitle.replaceAll(/\s+/g, ' ').trim()
  const news = newsTitle.replaceAll(/\s+/g, ' ').trim()
  const generic = /^(imagen|image|foto|photo|copia|copia de)$/i.test(title)
  const numeric = /^[\d\s._-]+$/.test(title)
  const meaningful = title.length >= 3 && title.length <= 120 && !generic && !numeric
  const base =
    meaningful && news.length > 0
      ? `Imagen «${title}» de la noticia «${news}»`
      : news.length > 0
        ? `Imagen de la noticia «${news}»`
        : `Imagen «${title || 'institucional'}»`
  return truncate(base, 300)
}

function csvEscape(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

async function writeCsv(
  path: string,
  headers: string[],
  rows: Record<string, string | number | null | undefined>[],
): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  const lines = [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(',')),
  ]
  await writeFile(path, `${lines.join('\n')}\n`, 'utf8')
}

async function readExistingManifest(path: string): Promise<ExistingManifest | null> {
  if (!existsSync(path)) return null
  try {
    const parsed: unknown = JSON.parse(await readFile(path, 'utf8'))
    return typeof parsed === 'object' && parsed !== null ? parsed : null
  } catch {
    return null
  }
}

function mergeImageStatus(entry: ImageEntry, existing: ExistingManifest | null): ImageEntry {
  const previous = existing?.images?.[entry.legacyMediaId]
  if (previous === undefined) return entry
  return {
    ...entry,
    status: previous.status === 'imported' || previous.status === 'failed' ? previous.status : 'pending',
    mediaId: typeof previous.mediaId === 'string' ? previous.mediaId : null,
    storageKey: typeof previous.storageKey === 'string' ? previous.storageKey : null,
    visibility: typeof previous.visibility === 'string' ? previous.visibility : null,
    error: typeof previous.error === 'string' ? previous.error : null,
    importedAt: typeof previous.importedAt === 'string' ? previous.importedAt : null,
  }
}

async function saveManifest(path: string, manifest: Manifest): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
}

async function writeRelationOutputs(
  options: CliOptions,
  manifest: Manifest,
): Promise<void> {
  const relationRows: Record<string, string | number | null>[] = []
  const newsEntries = Object.values(manifest.news).sort(
    (left, right) => Number(left.wpId) - Number(right.wpId),
  )
  for (const news of newsEntries) {
    const edgeMap = new Map<string, { roles: Role[]; orders: string[] }>()
    const roleArrays: [Role, string[]][] = [
      ['portada', news.cover === null ? [] : [news.cover]],
      ['cuerpo', news.body],
      ['galeria', news.gallery],
      ['carrusel', news.carousel],
      ['slider', news.slider],
    ]
    for (const [role, ids] of roleArrays) {
      ids.forEach((mediaId, index) => {
        const edge = edgeMap.get(mediaId) ?? { roles: [], orders: [] }
        if (!edge.roles.includes(role)) edge.roles.push(role)
        edge.orders.push(`${role}:${index}`)
        edgeMap.set(mediaId, edge)
      })
    }
    for (const [mediaId, edge] of edgeMap) {
      const image = manifest.images[mediaId]
      relationRows.push({
        noticia_wp_id: news.wpId,
        noticia_slug: news.slug,
        noticia_titulo: news.title,
        imagen_media_id: mediaId,
        imagen_wp_id: image?.attachmentWpId ?? '',
        roles: edge.roles.join('|'),
        ordenes: edge.orders.join('|'),
        archivo_local: image?.localPath ?? '',
        alt_origen: image?.altSource ?? '',
        estado_importacion: image?.status ?? '',
        media_id_nuevo: image?.mediaId ?? '',
      })
    }
  }

  await writeCsv(
    options.relationsPath,
    [
      'noticia_wp_id',
      'noticia_slug',
      'noticia_titulo',
      'imagen_media_id',
      'imagen_wp_id',
      'roles',
      'ordenes',
      'archivo_local',
      'alt_origen',
      'estado_importacion',
      'media_id_nuevo',
    ],
    relationRows,
  )

  const imageEntries = Object.values(manifest.images).sort(
    (left, right) =>
      Number(left.legacyMediaId.replace(/\D/g, '')) -
      Number(right.legacyMediaId.replace(/\D/g, '')),
  )
  const imageRows: Record<string, string | number | null>[] = imageEntries.map((image) => ({
    imagen_media_id: image.legacyMediaId,
    imagen_wp_id: image.attachmentWpId,
    nombre_original: image.originalName,
    archivo_local: image.localPath,
    mime_type: image.mimeType,
    tamano_bytes: image.sizeBytes,
    checksum_legacy: image.legacyChecksum,
    alt_legacy: image.legacyAlt ?? '',
    alt_propuesto: image.proposedAlt,
    alt_origen: image.altSource,
    portada_en: image.newsIds
      .filter((newsId) => image.rolesByNews[newsId]?.includes('portada'))
      .join('|'),
    noticias: image.newsIds.join('|'),
    estado_importacion: image.status,
    media_id_nuevo: image.mediaId ?? '',
    storage_key: image.storageKey ?? '',
    error: image.error ?? '',
  }))

  await writeCsv(
    options.imagesPath,
    [
      'imagen_media_id',
      'imagen_wp_id',
      'nombre_original',
      'archivo_local',
      'mime_type',
      'tamano_bytes',
      'checksum_legacy',
      'alt_legacy',
      'alt_propuesto',
      'alt_origen',
      'portada_en',
      'noticias',
      'estado_importacion',
      'media_id_nuevo',
      'storage_key',
      'error',
    ],
    imageRows,
  )
}

async function buildManifest(options: CliOptions): Promise<Manifest> {
  const inventoryDir = options.inventoryDir
  const legacyDir = options.legacyDir
  const mediaRows = parseCsv(await readFile(resolve(inventoryDir, 'medios.csv'), 'utf8'))
  const newsRows = parseCsv(await readFile(resolve(inventoryDir, 'noticias.csv'), 'utf8'))
  const dumpPath = resolve(legacyDir, 'bd/bd-web-legacy.sql')
  const sql = await readFile(dumpPath, 'utf8')

  const postRows = rowsForTable(sql, 'wp_posts')
  const postMetaRows = rowsForTable(sql, 'wp_postmeta')
  const slideRows = rowsForTable(sql, 'wp_nextend2_smartslider3_slides')

  const newsPosts = new Map<string, NewsPostContent>()
  for (const row of postRows) {
    if (row.length !== 23) continue
    if (row[20] !== 'post' || row[7] !== 'publish') continue
    const id = row[0] ?? null
    if (id === null) continue
    newsPosts.set(id, {
      content: row[4] ?? '',
      title: row[5] ?? '',
    })
  }

  const thumbnails = new Map<string, string>()
  const legacyAlts = new Map<string, string>()
  for (const row of postMetaRows) {
    if (row.length < 4) continue
    const postId = row[1] ?? null
    const key = row[2] ?? null
    const value = row[3] ?? null
    if (postId === null || key === null || value === null) continue
    if (key === '_thumbnail_id') thumbnails.set(postId, value)
    if (key === '_wp_attachment_image_alt') legacyAlts.set(postId, value)
  }

  const mediaByInventoryId = new Map<string, MediaRecord>()
  const mediaByWpId = new Map<string, MediaRecord>()
  const mediaByPath = new Map<string, MediaRecord>()

  for (const row of mediaRows) {
    const record: MediaRecord = {
      id: field(row, 'id'),
      wpId: field(row, 'wp_id'),
      title: field(row, 'titulo'),
      localPath: field(row, 'archivo_local'),
      mimeType: field(row, 'mime'),
      sizeBytes: Number(field(row, 'tamano_bytes') || '0'),
      legacyChecksum: field(row, 'checksum'),
      url: field(row, 'url_original'),
    }
    if (record.id.length === 0 || record.wpId.length === 0) continue
    mediaByInventoryId.set(record.id, record)
    mediaByWpId.set(record.wpId, record)

    const localPath = record.localPath.replace(/^web-legacy\//, '')
    const sources = [record.url, localPath, localPath.replace(/^wp-content\/uploads\//, '/wp-content/uploads/')]
    for (const source of sources) {
      for (const variant of pathVariants(source)) {
        if (!mediaByPath.has(variant)) mediaByPath.set(variant, record)
      }
    }
  }

  const lookupMediaByPath = (raw: string): MediaRecord | undefined => {
    for (const variant of pathVariants(raw)) {
      const found = mediaByPath.get(variant)
      if (found !== undefined) return found
    }
    return undefined
  }

  const sliderImages = new Map<number, string[]>()
  const sliderEntries = new Map<number, { id: number; order: number; mediaId: string }[]>()
  for (const row of slideRows) {
    if (row.length < 13) continue
    const id = Number(row[0] ?? '0')
    const slider = Number(row[2] ?? '0')
    const thumbnail = row[9] ?? ''
    const order = Number(row[11] ?? '0')
    if (!Number.isFinite(id) || !Number.isFinite(slider) || !Number.isFinite(order)) continue
    if (!thumbnail.startsWith('$upload$/')) continue
    const media = lookupMediaByPath(`/wp-content/uploads/${thumbnail.slice('$upload$/'.length)}`)
    if (media === undefined) continue
    const entries = sliderEntries.get(slider) ?? []
    entries.push({ id, order, mediaId: media.id })
    sliderEntries.set(slider, entries)
  }
  for (const [slider, entries] of sliderEntries) {
    entries.sort((left, right) => left.order - right.order || left.id - right.id)
    sliderImages.set(slider, entries.map((entry) => entry.mediaId))
  }

  const newsCsv: NewsCsvRow[] = newsRows
    .map((row) => ({
      wpId: field(row, 'wp_id'),
      slug: field(row, 'slug'),
      title: field(row, 'titulo'),
      publishedAt: field(row, 'fecha_publicacion'),
    }))
    .filter((row) => row.wpId.length > 0)
    .sort((left, right) => Number(left.wpId) - Number(right.wpId))

  const unresolved: string[] = []
  const newsRelations: Record<string, NewsRelation> = {}
  const imageRoles = new Map<string, Map<string, Role[]>>()
  const newsByWpId = new Map(newsCsv.map((row) => [row.wpId, row]))

  const addUnique = (target: string[], value: string) => {
    if (!target.includes(value)) target.push(value)
  }
  const registerRole = (mediaId: string, newsId: string, role: Role) => {
    const rolesByNews = imageRoles.get(mediaId) ?? new Map<string, Role[]>()
    const roles = rolesByNews.get(newsId) ?? []
    if (!roles.includes(role)) roles.push(role)
    rolesByNews.set(newsId, roles)
    imageRoles.set(mediaId, rolesByNews)
  }

  for (const news of newsCsv) {
    const post = newsPosts.get(news.wpId)
    if (post === undefined) {
      unresolved.push(`Contenido no encontrado para la noticia WP-POST-${news.wpId}`)
      continue
    }
    const content = post.content
    const coverMediaId = (() => {
      const attachmentId = thumbnails.get(news.wpId)
      if (attachmentId === undefined) return null
      const media = mediaByWpId.get(attachmentId)
      if (media === undefined) {
        unresolved.push(
          `Portada _thumbnail_id=${attachmentId} no encontrada en medios para la noticia ${news.wpId}`,
        )
        return null
      }
      return media.id
    })()

    const body: string[] = []
    for (const match of content.matchAll(/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)) {
      const src = match[1]
      if (src === undefined) continue
      const media = lookupMediaByPath(src)
      if (media === undefined) {
        unresolved.push(`Imagen de cuerpo no resuelta en noticia ${news.wpId}: ${src}`)
        continue
      }
      addUnique(body, media.id)
    }

    const gallery: string[] = []
    for (const match of content.matchAll(/\[gallery\b[^\]]*\bids\s*=\s*["']([^"']+)["']/gi)) {
      const ids = match[1]
      if (ids === undefined) continue
      for (const id of ids.split(',')) {
        const attachmentId = id.trim()
        if (attachmentId.length === 0) continue
        const media = mediaByWpId.get(attachmentId)
        if (media === undefined) {
          unresolved.push(
            `Adjunto de galería ${attachmentId} no encontrado en medios para la noticia ${news.wpId}`,
          )
          continue
        }
        addUnique(gallery, media.id)
      }
    }

    const carousel: string[] = []
    for (const match of content.matchAll(
      /\[su_carousel\b[^\]]*\bsource\s*=\s*["']media:\s*([^"']+)["']/gi,
    )) {
      const ids = match[1]
      if (ids === undefined) continue
      for (const id of ids.split(',')) {
        const attachmentId = id.trim()
        if (attachmentId.length === 0) continue
        const media = mediaByWpId.get(attachmentId)
        if (media === undefined) {
          unresolved.push(
            `Adjunto de carrusel ${attachmentId} no encontrado en medios para la noticia ${news.wpId}`,
          )
          continue
        }
        addUnique(carousel, media.id)
      }
    }

    const slider: string[] = []
    for (const match of content.matchAll(/\[smartslider3\b[^\]]*\bslider\s*=\s*["']?(\d+)/gi)) {
      const sliderId = match[1]
      if (sliderId === undefined) continue
      const images = sliderImages.get(Number(sliderId))
      if (images === undefined) {
        unresolved.push(
          `Slider ${sliderId} sin imágenes asociadas en la noticia ${news.wpId}`,
        )
        continue
      }
      for (const image of images) addUnique(slider, image)
    }

    if (coverMediaId !== null) registerRole(coverMediaId, news.wpId, 'portada')
    for (const mediaId of body) registerRole(mediaId, news.wpId, 'cuerpo')
    for (const mediaId of gallery) registerRole(mediaId, news.wpId, 'galeria')
    for (const mediaId of carousel) registerRole(mediaId, news.wpId, 'carrusel')
    for (const mediaId of slider) registerRole(mediaId, news.wpId, 'slider')

    const edgeIds = new Set<string>([
      ...(coverMediaId === null ? [] : [coverMediaId]),
      ...body,
      ...gallery,
      ...carousel,
      ...slider,
    ])
    newsRelations[news.wpId] = {
      wpId: news.wpId,
      title: news.title,
      slug: news.slug,
      publishedAt: news.publishedAt,
      cover: coverMediaId,
      body,
      gallery,
      carousel,
      slider,
      edgeCount: edgeIds.size,
    }
  }

  const existingManifest = await readExistingManifest(options.manifestPath)
  const images: Record<string, ImageEntry> = {}
  const missingFiles: string[] = []

  for (const [mediaId, rolesByNewsMap] of imageRoles) {
    const media = mediaByInventoryId.get(mediaId)
    if (media === undefined) {
      unresolved.push(`Medio ${mediaId} no encontrado en medios.csv`)
      continue
    }
    const newsIds = [...rolesByNewsMap.keys()].sort(
      (left, right) => Number(left) - Number(right),
    )
    const rolesByNews: Record<string, Role[]> = {}
    for (const newsId of newsIds) {
      rolesByNews[newsId] = rolesByNewsMap.get(newsId) ?? []
    }
    const coverNewsId = newsIds.find((newsId) => rolesByNews[newsId]?.includes('portada'))
    const primaryNewsId =
      coverNewsId ??
      [...newsIds].sort((left, right) => {
        const dateCompare = (newsByWpId.get(right)?.publishedAt ?? '').localeCompare(
          newsByWpId.get(left)?.publishedAt ?? '',
        )
        return dateCompare !== 0 ? dateCompare : Number(right) - Number(left)
      })[0] ??
      ''
    const primaryNewsTitle = newsByWpId.get(primaryNewsId)?.title ?? ''
    const rawAlt = (legacyAlts.get(media.wpId) ?? '').trim()
    const legacyAlt = rawAlt.length > 0 ? truncate(rawAlt, 300) : null
    const altSource: ImageEntry['altSource'] = legacyAlt === null ? 'propuesta' : 'legacy'
    const absolutePath = resolve(REPO_ROOT, media.localPath)
    const exists = existsSync(absolutePath)
    const actualSize = exists ? statSync(absolutePath).size : media.sizeBytes
    if (!exists) missingFiles.push(media.localPath)

    const entry: ImageEntry = {
      legacyMediaId: media.id,
      attachmentWpId: media.wpId,
      originalName: basename(media.localPath),
      localPath: media.localPath,
      legacyTitle: media.title,
      mimeType: media.mimeType,
      sizeBytes: exists ? actualSize : media.sizeBytes,
      legacyChecksum: media.legacyChecksum,
      legacyAlt,
      proposedAlt: legacyAlt ?? proposedAlt(media.title, primaryNewsTitle),
      altSource,
      primaryNewsId,
      primaryNewsTitle,
      newsIds,
      rolesByNews,
      status: 'pending',
      mediaId: null,
      storageKey: null,
      visibility: null,
      error: null,
      importedAt: null,
    }
    images[media.id] = mergeImageStatus(entry, existingManifest)
  }

  const totalRoleOccurrences = Object.values(newsRelations).reduce(
    (total, news) =>
      total +
      (news.cover === null ? 0 : 1) +
      news.body.length +
      news.gallery.length +
      news.carousel.length +
      news.slider.length,
    0,
  )
  const imageEntries = Object.values(images)
  const manifest: Manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    inventoryDir,
    legacyDir,
    totals: {
      news: newsCsv.length,
      uniqueImages: imageEntries.length,
      relations: Object.values(newsRelations).reduce((total, news) => total + news.edgeCount, 0),
      roleOccurrences: totalRoleOccurrences,
      withCover: Object.values(newsRelations).filter((news) => news.cover !== null).length,
      withoutCover: Object.values(newsRelations).filter((news) => news.cover === null).length,
      withoutImages: Object.values(newsRelations).filter((news) => news.edgeCount === 0).length,
      legacyAlt: imageEntries.filter((entry) => entry.altSource === 'legacy').length,
      proposedAlt: imageEntries.filter((entry) => entry.altSource === 'propuesta').length,
      sharedImages: imageEntries.filter((entry) => entry.newsIds.length > 1).length,
      missingFiles: missingFiles.length,
      unresolvedReferences: unresolved.length,
    },
    news: newsRelations,
    images,
    unresolved,
    missingFiles,
  }

  return manifest
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2))
  const manifest = await buildManifest(options)
  await saveManifest(options.manifestPath, manifest)
  await writeRelationOutputs(options, manifest)

  console.log(
    `[migración] Relación calculada: ${manifest.totals.news} noticias, ${manifest.totals.relations} relaciones noticia-imagen, ${manifest.totals.uniqueImages} imágenes únicas.`,
  )
  console.log(
    `[migración] Portadas: ${manifest.totals.withCover}; sin portada: ${manifest.totals.withoutCover}; sin imágenes: ${manifest.totals.withoutImages}.`,
  )
  console.log(
    `[migración] Alt legacy: ${manifest.totals.legacyAlt}; alt propuesto: ${manifest.totals.proposedAlt}; compartidas: ${manifest.totals.sharedImages}.`,
  )
  console.log(
    `[migración] Faltantes: ${manifest.totals.missingFiles} archivos; referencias sin resolver: ${manifest.totals.unresolvedReferences}.`,
  )
  console.log(`[migración] Manifiesto: ${options.manifestPath}`)
  console.log(`[migración] Relaciones CSV: ${options.relationsPath}`)
  console.log(`[migración] Imágenes CSV: ${options.imagesPath}`)

  if (manifest.unresolved.length > 0) {
    console.error(manifest.unresolved.slice(0, 20).join('\n'))
    throw new Error('La relación tiene referencias sin resolver.')
  }
  if (manifest.missingFiles.length > 0) {
    console.error(manifest.missingFiles.slice(0, 20).join('\n'))
    throw new Error('Faltan archivos de imagen para migrar.')
  }

  if (!options.apply) {
    console.log('[migración] Ejecución en seco. Usa --apply para subir las imágenes.')
    return
  }

  loadEnvFile()
  const env = loadEnv()
  const uploadDir = await ensureUploadDir(env.UPLOAD_DIR)
  const logger = createLogger({ ...env, LOG_LEVEL: 'warn' })
  const database = createDatabase(env.DATABASE_URL, { logger })

  try {
    const [actorRow] = await database.db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(and(eq(schema.users.isActive, true), isNull(schema.users.deletedAt)))
      .orderBy(asc(schema.users.createdAt))
      .limit(1)
    if (actorRow === undefined) {
      throw new Error('No hay un usuario activo para registrar la auditoría.')
    }
    const actor = {
      userId: actorRow.id,
      requestId: 'migration-news-images',
      userAgent: 'migration-news-images-script',
    }
    const mediaService = createMediaService({
      repository: createMediaRepository(database.db),
      audit: createAuditService({ db: database.db, logger }),
      uploadDir,
    })

    const imageEntries = Object.values(manifest.images).sort(
      (left, right) =>
        Number(left.legacyMediaId.replace(/\D/g, '')) -
        Number(right.legacyMediaId.replace(/\D/g, '')),
    )
    const selected = options.limit === undefined ? imageEntries : imageEntries.slice(0, options.limit)
    let importedNow = 0
    let reused = 0
    let skipped = 0
    let failures = 0

    for (let index = 0; index < selected.length; index += 1) {
      const entry = selected[index]
      if (entry === undefined) continue
      const source = `web-legacy:${entry.legacyMediaId}`

      if (entry.status === 'imported' && entry.mediaId !== null) {
        const [existing] = await database.db
          .select({
            id: schema.media.id,
            visibility: schema.media.visibility,
            storageKey: schema.media.storageKey,
            deletedAt: schema.media.deletedAt,
          })
          .from(schema.media)
          .where(eq(schema.media.id, entry.mediaId))
          .limit(1)
        if (existing !== undefined && existing.deletedAt === null) {
          if (existing.visibility !== 'public') {
            await mediaService.update(existing.id, { visibility: 'public' }, actor)
          }
          skipped += 1
          continue
        }
      }

      const [existingBySource] = await database.db
        .select({
          id: schema.media.id,
          visibility: schema.media.visibility,
          storageKey: schema.media.storageKey,
        })
        .from(schema.media)
        .where(
          and(
            eq(schema.media.source, source),
            eq(schema.media.kind, 'image'),
            isNull(schema.media.deletedAt),
          ),
        )
        .limit(1)

      if (existingBySource !== undefined) {
        if (existingBySource.visibility !== 'public') {
          await mediaService.update(existingBySource.id, { visibility: 'public' }, actor)
        }
        entry.status = 'imported'
        entry.mediaId = existingBySource.id
        entry.storageKey = existingBySource.storageKey
        entry.visibility = 'public'
        entry.error = null
        entry.importedAt = entry.importedAt ?? new Date().toISOString()
        reused += 1
        await saveManifest(options.manifestPath, manifest)
        continue
      }

      try {
        const absolutePath = resolve(REPO_ROOT, entry.localPath)
        const buffer = await readFile(absolutePath)
        const uploaded = await mediaService.upload(
          {
            buffer,
            originalName: entry.originalName,
            mimeType: entry.mimeType,
            altText: entry.proposedAlt,
            ...(entry.legacyTitle.length > 0
              ? { title: truncate(entry.legacyTitle, 300) }
              : {}),
            source,
            ...(entry.altSource === 'propuesta' ? { accessibilityNotes: ALT_NOTE } : {}),
          },
          actor,
        )
        const publicMedia = await mediaService.update(
          uploaded.media.id,
          { visibility: 'public' },
          actor,
        )
        entry.status = 'imported'
        entry.mediaId = publicMedia.id
        entry.storageKey = publicMedia.storageKey
        entry.visibility = publicMedia.visibility
        entry.error = null
        entry.importedAt = new Date().toISOString()
        importedNow += 1
      } catch (error) {
        entry.status = 'failed'
        entry.error = error instanceof Error ? error.message : String(error)
        failures += 1
      }

      await saveManifest(options.manifestPath, manifest)
      if ((index + 1) % 25 === 0 || index === selected.length - 1) {
        console.log(
          `[migración] Procesadas ${index + 1}/${selected.length}: importadas ahora ${importedNow}, reutilizadas ${reused}, omitidas ${skipped}, fallidas ${failures}.`,
        )
      }
    }

    await writeRelationOutputs(options, manifest)
    console.log(
      `[migración] Finalizado: ${importedNow} importadas ahora, ${reused} reutilizadas, ${skipped} omitidas, ${failures} fallidas.`,
    )
    if (failures > 0) process.exitCode = 1
  } finally {
    await database.close()
  }
}

main().catch((error: unknown) => {
  console.error(
    `[migración] ${error instanceof Error ? error.message : 'No se pudo completar la migración.'}`,
  )
  process.exit(1)
})
