import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { and, asc, eq, isNull } from 'drizzle-orm'
import { loadEnv } from '../../src/config/env.js'
import { loadEnvFile } from '../../src/config/env-file.js'
import { sanitizeRichText, richTextToPlainText } from '../../src/core/content/sanitize.js'
import { createDatabase } from '../../src/db/client.js'
import * as schema from '../../src/db/schema/index.js'
import { createLogger } from '../../src/lib/logger.js'
import { createAuditService } from '../../src/modules/auth/audit.js'
import { createMediaRepository } from '../../src/modules/media/media.repository.js'
import { createMediaService } from '../../src/modules/media/media.service.js'
import { createNewsRepository } from '../../src/modules/news/news.repository.js'
import { createNewsService } from '../../src/modules/news/news.service.js'
import { createRedirectsRepository } from '../../src/modules/redirects/redirects.repository.js'
import { createRedirectsService } from '../../src/modules/redirects/redirects.service.js'
import { ensureUploadDir } from '../../src/storage/upload-dir.js'

const REPO_ROOT = resolve(fileURLToPath(new URL('../../../../', import.meta.url)))
const IMAGE_MANIFEST_PATH = resolve(REPO_ROOT, 'var/migration/news-images-manifest.json')
const NEWS_MANIFEST_PATH = resolve(REPO_ROOT, 'var/migration/news-migration-manifest.json')
const LEGACY_DUMP_PATH = resolve(REPO_ROOT, 'web-legacy/bd/bd-web-legacy.sql')
const MAX_BODY_LENGTH = 100_000
const CATEGORY_NAME = 'Actualidad'
const CATEGORY_SLUG = 'actualidad'
const REDIRECT_REASON = 'migracion_noticias_legacy'

type Tuple = (string | null)[]

type ImageManifestEntry = {
  legacyMediaId: string
  attachmentWpId: string
  localPath: string
  proposedAlt: string
  legacyAlt: string | null
  status: string
  mediaId: string | null
}

type ImageManifestNews = {
  wpId: string
  title: string
  slug: string
  publishedAt: string
  cover: string | null
  body: string[]
  gallery: string[]
  carousel: string[]
  slider: string[]
}

type ImageManifest = {
  totals: {
    news: number
    uniqueImages: number
    relations: number
  }
  news: Record<string, ImageManifestNews>
  images: Record<string, ImageManifestEntry>
}

type LegacyPost = {
  wpId: string
  title: string
  content: string
  date: string
  excerpt: string
}

type PreparedNews = {
  wpId: string
  title: string
  slug: string
  publishedAt: string
  excerpt: string | null
  coverMediaId: string | null
  coverSource: 'legacy' | 'derived' | null
  derivedCoverLegacyId: string | null
  bodyHtml: string
  bodyTextLength: number
  images: string[]
  inlineImages: number
  pendingLinks: string[]
  warnings: string[]
  addedTitleParagraph: boolean
}

type NewsMigrationManifestEntry = {
  wpId: string
  newsId: string | null
  slug: string
  title: string
  publishedAt: string
  coverMediaId: string | null
  coverSource: 'legacy' | 'derived' | null
  status: 'pending' | 'created' | 'existing' | 'failed'
  redirectStored: boolean
  error: string | null
  warnings: string[]
  migratedAt: string | null
}

type ExistingNewsManifest = {
  news?: Record<string, Partial<NewsMigrationManifestEntry>>
}

type PreparedContext = {
  imageManifest: ImageManifest
  imageByLegacyId: Map<string, ImageManifestEntry>
  imageByAttachmentId: Map<string, ImageManifestEntry>
  imageByMediaId: Map<string, ImageManifestEntry>
  imageByUploadPath: Map<string, ImageManifestEntry>
  newsByLegacyPath: Map<string, string>
  legacyPosts: Map<string, LegacyPost>
}

function parseArgs(argv: string[]): { apply: boolean; manifestPath: string } {
  const manifestArgIndex = argv.indexOf('--manifest')
  const manifestPath =
    manifestArgIndex >= 0 && argv[manifestArgIndex + 1] !== undefined
      ? resolve(REPO_ROOT, argv[manifestArgIndex + 1] ?? '')
      : NEWS_MANIFEST_PATH
  return { apply: argv.includes('--apply'), manifestPath }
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

async function loadLegacyPosts(dumpPath: string): Promise<Map<string, LegacyPost>> {
  const sql = await readFile(dumpPath, 'utf8')
  const posts = new Map<string, LegacyPost>()
  for (const row of rowsForTable(sql, 'wp_posts')) {
    if (row.length !== 23) continue
    if (row[20] !== 'post' || row[7] !== 'publish') continue
    const wpId = row[0] ?? null
    if (wpId === null) continue
    posts.set(wpId, {
      wpId,
      title: row[5] ?? '',
      content: row[4] ?? '',
      date: row[2] ?? '',
      excerpt: row[6] ?? '',
    })
  }
  return posts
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

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function decodeBasicEntities(value: string): string {
  return value
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&#8217;', '’')
    .replaceAll('&#8211;', '–')
    .replaceAll('&#8212;', '—')
}

function stripTags(value: string): string {
  return decodeBasicEntities(value.replaceAll(/<[^>]+>/g, ' ')).replaceAll(/\s+/g, ' ').trim()
}

function parseAttributes(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const regex = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))/g
  for (const match of raw.matchAll(regex)) {
    const key = match[1]?.toLowerCase()
    if (key === undefined) continue
    attrs[key] = decodeBasicEntities(match[2] ?? match[3] ?? match[4] ?? '')
  }
  return attrs
}

function getAttribute(tag: string, name: string): string | undefined {
  const regex = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i')
  const match = regex.exec(tag)
  return match === null ? undefined : decodeBasicEntities(match[1] ?? match[2] ?? '')
}

function legacyDateToIso(value: string, fallbackDate: string): string {
  const trimmed = value.trim()
  if (trimmed.length > 0) {
    const normalized = trimmed.replace(' ', 'T')
    const date = new Date(`${normalized}-05:00`)
    if (!Number.isNaN(date.getTime())) return date.toISOString()
  }
  const date = new Date(`${fallbackDate}T12:00:00-05:00`)
  if (!Number.isNaN(date.getTime())) return date.toISOString()
  throw new Error(`Fecha inválida en noticia legacy: ${value}`)
}

function createPreparedContext(imageManifest: ImageManifest, legacyPosts: Map<string, LegacyPost>): PreparedContext {
  const imageByLegacyId = new Map<string, ImageManifestEntry>()
  const imageByAttachmentId = new Map<string, ImageManifestEntry>()
  const imageByMediaId = new Map<string, ImageManifestEntry>()
  const imageByUploadPath = new Map<string, ImageManifestEntry>()
  const newsByLegacyPath = new Map<string, string>()

  for (const [legacyId, entry] of Object.entries(imageManifest.images)) {
    if (entry.status !== 'imported' || entry.mediaId === null) {
      throw new Error(`La imagen ${legacyId} no está importada. Ejecuta primero migration:news-images -- --apply.`)
    }
    imageByLegacyId.set(legacyId, entry)
    imageByAttachmentId.set(entry.attachmentWpId, entry)
    imageByMediaId.set(entry.mediaId, entry)
    const localPath = entry.localPath.replace(/^web-legacy\//, '')
    for (const source of [localPath, localPath.replace(/^wp-content\/uploads\//, '/wp-content/uploads/')]) {
      for (const variant of pathVariants(source)) {
        if (!imageByUploadPath.has(variant)) imageByUploadPath.set(variant, entry)
      }
    }
  }

  for (const news of Object.values(imageManifest.news)) {
    const normalized = `/${news.slug.replace(/^\/+|\/+$/g, '')}`
    newsByLegacyPath.set(normalized, news.slug)
  }

  return {
    imageManifest,
    imageByLegacyId,
    imageByAttachmentId,
    imageByMediaId,
    imageByUploadPath,
    newsByLegacyPath,
    legacyPosts,
  }
}

function resolveUploadEntry(context: PreparedContext, raw: string): ImageManifestEntry | undefined {
  for (const variant of pathVariants(raw)) {
    const found = context.imageByUploadPath.get(variant)
    if (found !== undefined) return found
  }
  return undefined
}

function rewriteLegacyLink(
  raw: string,
  context: PreparedContext,
  pendingLinks: string[],
): string {
  const value = raw.trim()
  if (value.length === 0) return ''
  if (/^(?:mailto:|tel:|#)/i.test(value)) return value

  let candidate = value
  if (candidate.startsWith('//')) candidate = `https:${candidate}`
  if (/^www\./i.test(candidate)) candidate = `https://${candidate}`

  if (/^https?:\/\//i.test(candidate)) {
    let parsed: URL
    try {
      parsed = new URL(candidate)
    } catch {
      return candidate
    }
    if (!/(^|\.)centroprovincialnordeste\.com\.co$/i.test(parsed.hostname)) return candidate
    const path = parsed.pathname.replace(/\/+$/, '') || '/'
    if (context.newsByLegacyPath.has(path)) {
      return `/noticias/${context.newsByLegacyPath.get(path) ?? ''}`
    }
    if (path.startsWith('/wp-content/uploads/')) {
      const media = resolveUploadEntry(context, path)
      if (media?.mediaId !== null && media?.mediaId !== undefined) {
        return `/api/v1/media/${media.mediaId}`
      }
    }
    pendingLinks.push(candidate)
    return candidate
  }

  if (candidate.startsWith('/')) {
    const path = candidate.replace(/\/+$/, '') || '/'
    if (context.newsByLegacyPath.has(path)) {
      return `/noticias/${context.newsByLegacyPath.get(path) ?? ''}`
    }
    if (path.startsWith('/wp-content/uploads/')) {
      const media = resolveUploadEntry(context, path)
      if (media?.mediaId !== null && media?.mediaId !== undefined) {
        return `/api/v1/media/${media.mediaId}`
      }
    }
    pendingLinks.push(candidate)
    return candidate
  }

  pendingLinks.push(candidate)
  return candidate
}

function figureHtml(
  mediaId: string,
  context: PreparedContext,
  skipMediaIds: Set<string>,
  warnings: string[],
): string {
  if (skipMediaIds.has(mediaId)) return ''
  const entry = context.imageByMediaId.get(mediaId)
  if (entry === undefined) {
    warnings.push(`Media ${mediaId} sin entrada en el manifiesto de imágenes.`)
    return ''
  }
  return `<figure><img src="/api/v1/media/${mediaId}" alt="${escapeHtml(entry.proposedAlt)}" loading="lazy"></figure>`
}

function mediaIdsFromAttachments(
  rawIds: string,
  context: PreparedContext,
  warnings: string[],
): string[] {
  const mediaIds: string[] = []
  for (const attachmentId of rawIds.split(',')) {
    const trimmed = attachmentId.trim()
    if (trimmed.length === 0) continue
    const entry = context.imageByAttachmentId.get(trimmed)
    if (entry === undefined || entry.mediaId === null) {
      warnings.push(`Adjunto ${trimmed} sin media migrado.`)
      continue
    }
    if (!mediaIds.includes(entry.mediaId)) mediaIds.push(entry.mediaId)
  }
  return mediaIds
}

function convertLegacyHtml({
  content,
  news,
  context,
  skipMediaIds,
  derivedCoverMediaId,
}: {
  content: string
  news: ImageManifestNews
  context: PreparedContext
  skipMediaIds: Set<string>
  derivedCoverMediaId: string | null
}): { html: string; pendingLinks: string[]; warnings: string[]; inlineImages: number; addedTitleParagraph: boolean } {
  const pendingLinks: string[] = []
  const warnings: string[] = []
  let html = content

  const convertIframe = (tag: string): string => {
    const src = getAttribute(tag, 'src') ?? ''
    if (src.length === 0) return ''
    let url = src.startsWith('//') ? `https:${src}` : src
    const youtubeMatch = /youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]+)/i.exec(url)
    if (youtubeMatch?.[1] !== undefined) {
      url = `https://www.youtube.com/watch?v=${youtubeMatch[1]}`
    } else {
      const videoMatch = /youtu\.be\/([a-zA-Z0-9_-]+)/i.exec(url)
      if (videoMatch?.[1] !== undefined) url = `https://www.youtube.com/watch?v=${videoMatch[1]}`
    }
    if (!/^https?:\/\//i.test(url)) return ''
    return `<p><a href="${escapeHtml(url)}">Ver video</a></p>`
  }

  html = html.replaceAll(/<!--[\s\S]*?-->/g, '')
  html = html.replaceAll(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
  html = html.replaceAll(/<object\b[^>]*>[\s\S]*?<\/object>/gi, '')
  html = html.replaceAll(/<embed\b[^>]*>/gi, '')
  html = html.replaceAll(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, (match) => convertIframe(match))
  html = html.replaceAll(/<iframe\b[^>]*\/?>/gi, (match) => convertIframe(match))
  html = html.replaceAll(/\[\/?caption(?:\s[^\]]*)?\]/gi, '')
  html = html.replaceAll(/<(\/?)h1\b/gi, '<$1h2')
  html = html.replaceAll(/<(\/?)h[56]\b/gi, '<$1h4')

  html = html.replaceAll(
    /(<a\b[^>]*?\bhref\s*=\s*)(["'])([^"']*)\2/gi,
    (_match, prefix: string, quote: string, href: string) =>
      `${prefix}${quote}${escapeHtml(rewriteLegacyLink(decodeBasicEntities(href), context, pendingLinks))}${quote}`,
  )

  html = html.replaceAll(/<img\b[^>]*>/gi, (tag) => {
    const src = getAttribute(tag, 'src') ?? ''
    if (src.length === 0) return ''
    const entry = resolveUploadEntry(context, src)
    if (entry === undefined || entry.mediaId === null) {
      warnings.push(`Imagen sin resolver en cuerpo: ${src}`)
      return ''
    }
    if (skipMediaIds.has(entry.mediaId)) return ''
    const rawAlt = (getAttribute(tag, 'alt') ?? '').trim()
    const alt = rawAlt.length > 0 ? rawAlt : entry.proposedAlt
    return `<figure><img src="/api/v1/media/${entry.mediaId}" alt="${escapeHtml(alt)}" loading="lazy"></figure>`
  })

  const galleryMediaIds = (attrsRaw: string): string[] => {
    const attrs = parseAttributes(attrsRaw)
    const ids = attrs.ids ?? ''
    const resolved = mediaIdsFromAttachments(ids, context, warnings)
    if (resolved.length > 0) return resolved
    return news.gallery
      .map((legacyId) => context.imageByLegacyId.get(legacyId)?.mediaId ?? null)
      .filter((mediaId): mediaId is string => mediaId !== null)
  }
  const carouselMediaIds = (attrsRaw: string): string[] => {
    const attrs = parseAttributes(attrsRaw)
    const source = (attrs.source ?? '').replace(/^media:\s*/i, '')
    const resolved = mediaIdsFromAttachments(source, context, warnings)
    if (resolved.length > 0) return resolved
    return news.carousel
      .map((legacyId) => context.imageByLegacyId.get(legacyId)?.mediaId ?? null)
      .filter((mediaId): mediaId is string => mediaId !== null)
  }
  const sliderMediaIds = (): string[] =>
    news.slider
      .map((legacyId) => context.imageByLegacyId.get(legacyId)?.mediaId ?? null)
      .filter((mediaId): mediaId is string => mediaId !== null)

  const renderFigures = (mediaIds: string[]): string =>
    mediaIds
      .map((mediaId) => figureHtml(mediaId, context, skipMediaIds, warnings))
      .filter((value) => value.length > 0)
      .join('\n')

  html = html.replaceAll(
    /<p\b[^>]*>\s*\[gallery\b([^\]]*)\]\s*<\/p>/gi,
    (_match, attrs: string) => renderFigures(galleryMediaIds(attrs)),
  )
  html = html.replaceAll(
    /<p\b[^>]*>\s*\[su_carousel\b([^\]]*)\]\s*<\/p>/gi,
    (_match, attrs: string) => renderFigures(carouselMediaIds(attrs)),
  )
  html = html.replaceAll(
    /<p\b[^>]*>\s*\[smartslider3\b([^\]]*)\]\s*<\/p>/gi,
    () => renderFigures(sliderMediaIds()),
  )
  html = html.replaceAll(/\[gallery\b([^\]]*)\]/gi, (_match, attrs: string) =>
    renderFigures(galleryMediaIds(attrs)),
  )
  html = html.replaceAll(/\[su_carousel\b([^\]]*)\]/gi, (_match, attrs: string) =>
    renderFigures(carouselMediaIds(attrs)),
  )
  html = html.replaceAll(/\[smartslider3\b([^\]]*)\]/gi, () => renderFigures(sliderMediaIds()))

  html = html.replaceAll(
    /\[su_carousel\b[^\]]*\]|\[smartslider3\b[^\]]*\]|\[gallery\b[^\]]*\]/gi,
    '',
  )

  html = html.replaceAll(
    /\[button\b([^\]]*)\]([\s\S]*?)\[\/button\]/gi,
    (_match, attrsRaw: string, labelRaw: string) => {
      const attrs = parseAttributes(attrsRaw)
      const hrefRaw = attrs.link ?? attrs.url ?? ''
      const label = stripTags(labelRaw) || 'Ver más'
      const href = rewriteLegacyLink(hrefRaw, context, pendingLinks)
      if (href.length === 0) return escapeHtml(label)
      return `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`
    },
  )

  html = html.replaceAll(/\[su_document\b([^\]]*)\]/gi, (_match, attrsRaw: string) => {
    const attrs = parseAttributes(attrsRaw)
    const href = rewriteLegacyLink(attrs.url ?? '', context, pendingLinks)
    return href.length > 0 ? `<a href="${escapeHtml(href)}">Ver documento</a>` : ''
  })
  html = html.replaceAll(/\[su_youtube\b([^\]]*)\]/gi, (_match, attrsRaw: string) => {
    const attrs = parseAttributes(attrsRaw)
    const href = rewriteLegacyLink(attrs.url ?? '', context, pendingLinks)
    return href.length > 0 ? `<a href="${escapeHtml(href)}">Ver video</a>` : ''
  })
  html = html.replaceAll(/\[su_divider\b[^\]]*\]/gi, '<hr>')
  html = html.replaceAll(/\[su_spacer\b[^\]]*\]/gi, '')
  html = html.replaceAll(/\[[a-zA-Z][a-zA-Z0-9_-]*(?:\s[^\]]*)?\]/g, '')

  html = html.replaceAll(/<p\b[^>]*>(?:\s|&nbsp;)*<\/p>/gi, '')
  html = html.replaceAll(/<a\b[^>]*>\s*<\/a>/gi, '')
  html = sanitizeRichText(html)

  let bodyText = richTextToPlainText(html)
  let addedTitleParagraph = false
  if (bodyText.length === 0) {
    html = sanitizeRichText(`<p>${escapeHtml(news.title)}</p>\n${html}`)
    bodyText = richTextToPlainText(html)
    addedTitleParagraph = true
  }

  const inlineImages = (html.match(/<img\b/gi) ?? []).length
  if (derivedCoverMediaId !== null && !html.includes(`/api/v1/media/${derivedCoverMediaId}`)) {
    warnings.push('La portada derivada no aparece en el cuerpo; se conservó solo como portada.')
  }

  return { html, pendingLinks, warnings, inlineImages, addedTitleParagraph }
}

function extractBodyImages(html: string): { html: string; mediaIds: string[] } {
  const mediaIds: string[] = []
  for (const match of html.matchAll(/<img\b[^>]*\bsrc\s*=\s*["']\/api\/v1\/media\/([0-9a-fA-F-]+)["']/g)) {
    const mediaId = match[1]
    if (mediaId !== undefined && !mediaIds.includes(mediaId)) mediaIds.push(mediaId)
  }
  let cleaned = html
  cleaned = cleaned.replaceAll(/<a\b[^>]*>\s*<figure\b[^>]*>[\s\S]*?<\/figure>\s*<\/a>/gi, '')
  cleaned = cleaned.replaceAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/gi, '')
  cleaned = cleaned.replaceAll(/<img\b[^>]*>/gi, '')
  cleaned = cleaned.replaceAll(/<a\b[^>]*>\s*<\/a>/gi, '')
  cleaned = cleaned.replaceAll(/<p\b[^>]*>(?:\s|&nbsp;)*<\/p>/gi, '')
  return { html: sanitizeRichText(cleaned), mediaIds }
}

function prepareNews(context: PreparedContext): PreparedNews[] {
  const prepared: PreparedNews[] = []
  const newsEntries = Object.values(context.imageManifest.news).sort(
    (left, right) => Number(left.wpId) - Number(right.wpId),
  )

  for (const news of newsEntries) {
    const legacyPost = context.legacyPosts.get(news.wpId)
    if (legacyPost === undefined) {
      throw new Error(`No se encontró el contenido legacy de la noticia WP-POST-${news.wpId}.`)
    }
    const legacyCover = news.cover === null ? null : context.imageByLegacyId.get(news.cover)
    let coverMediaId = legacyCover?.mediaId ?? null
    let coverSource: PreparedNews['coverSource'] = coverMediaId === null ? null : 'legacy'
    let derivedCoverLegacyId: string | null = null

    if (coverMediaId === null) {
      const candidates = [...news.body, ...news.gallery, ...news.carousel, ...news.slider]
      for (const legacyId of candidates) {
        const candidate = context.imageByLegacyId.get(legacyId)
        if (candidate?.mediaId !== null && candidate?.mediaId !== undefined) {
          derivedCoverLegacyId = legacyId
          coverMediaId = candidate.mediaId
          coverSource = 'derived'
          break
        }
      }
    }

    const skipMediaIds = new Set<string>()
    if (coverSource === 'derived' && coverMediaId !== null) skipMediaIds.add(coverMediaId)

    const conversion = convertLegacyHtml({
      content: legacyPost.content,
      news,
      context,
      skipMediaIds,
      derivedCoverMediaId: coverSource === 'derived' ? coverMediaId : null,
    })

    const title = legacyPost.title.trim() || news.title
    const extracted = extractBodyImages(conversion.html)
    let bodyHtml = extracted.html
    let bodyTextLength = richTextToPlainText(bodyHtml).length
    let addedTitleParagraph = conversion.addedTitleParagraph
    if (bodyTextLength === 0) {
      bodyHtml = sanitizeRichText(`<p>${escapeHtml(title)}</p>\n${bodyHtml}`)
      bodyTextLength = richTextToPlainText(bodyHtml).length
      addedTitleParagraph = true
    }
    if (bodyHtml.length > MAX_BODY_LENGTH) {
      throw new Error(
        `La noticia ${news.wpId} supera el máximo de ${MAX_BODY_LENGTH} caracteres tras la conversión (${bodyHtml.length}).`,
      )
    }

    const publishedAt = legacyDateToIso(legacyPost.date, news.publishedAt)
    const excerpt = legacyPost.excerpt.trim()
    prepared.push({
      wpId: news.wpId,
      title,
      slug: news.slug,
      publishedAt,
      excerpt: excerpt.length > 0 ? excerpt.slice(0, 500) : null,
      coverMediaId,
      coverSource,
      derivedCoverLegacyId,
      bodyHtml,
      bodyTextLength,
      images: extracted.mediaIds,
      inlineImages: extracted.mediaIds.length,
      pendingLinks: [...new Set(conversion.pendingLinks)],
      warnings: conversion.warnings,
      addedTitleParagraph,
    })
  }

  return prepared
}

async function readExistingManifest(path: string): Promise<ExistingNewsManifest | null> {
  if (!existsSync(path)) return null
  try {
    const parsed: unknown = JSON.parse(await readFile(path, 'utf8'))
    return typeof parsed === 'object' && parsed !== null ? parsed : null
  } catch {
    return null
  }
}

async function saveManifest(path: string, manifest: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2))
  if (!existsSync(IMAGE_MANIFEST_PATH)) {
    throw new Error(
      'No existe var/migration/news-images-manifest.json. Ejecuta primero migration:news-images -- --apply.',
    )
  }
  const imageManifest = JSON.parse(await readFile(IMAGE_MANIFEST_PATH, 'utf8')) as ImageManifest
  const legacyPosts = await loadLegacyPosts(LEGACY_DUMP_PATH)
  const context = createPreparedContext(imageManifest, legacyPosts)
  const prepared = prepareNews(context)

  const withCover = prepared.filter((item) => item.coverMediaId !== null).length
  const derived = prepared.filter((item) => item.coverSource === 'derived').length
  const withoutCover = prepared.filter((item) => item.coverMediaId === null).length
  const withoutInline = prepared.filter((item) => item.inlineImages === 0).length
  const pendingLinks = prepared.reduce((total, item) => total + item.pendingLinks.length, 0)
  const unresolvedImages = prepared.reduce(
    (total, item) =>
      total + item.warnings.filter((warning) => warning.startsWith('Imagen sin resolver')).length,
    0,
  )
  const titleParagraphs = prepared.filter((item) => item.addedTitleParagraph).length
  const maxBodyLength = Math.max(...prepared.map((item) => item.bodyHtml.length))

  console.log(
    `[migración noticias] Preparadas ${prepared.length} noticias; portadas ${withCover} (${derived} derivadas), sin portada ${withoutCover}.`,
  )
  console.log(
    `[migración noticias] Sin imágenes internas: ${withoutInline}; imágenes sin resolver: ${unresolvedImages}; enlaces legacy pendientes: ${pendingLinks}; párrafos de título agregados: ${titleParagraphs}; bodyHtml máximo: ${maxBodyLength}.`,
  )
  if (unresolvedImages > 0) {
    for (const item of prepared) {
      for (const warning of item.warnings.filter((entry) => entry.startsWith('Imagen sin resolver'))) {
        console.error(`[migración noticias] ${item.wpId}: ${warning}`)
      }
    }
    throw new Error('Hay imágenes internas sin resolver en el contenido.')
  }

  if (!options.apply) {
    const derivedSamples = prepared
      .filter((item) => item.coverSource === 'derived')
      .slice(0, 5)
      .map((item) => `${item.wpId}→${item.coverMediaId}`)
    console.log(`[migración noticias] Portadas derivadas de muestra: ${derivedSamples.join(', ')}`)
    console.log('[migración noticias] Ejecución en seco. Usa --apply para insertar las noticias.')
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
      requestId: 'migration-news',
      userAgent: 'migration-news-script',
    }
    const audit = createAuditService({ db: database.db, logger })
    const mediaService = createMediaService({
      repository: createMediaRepository(database.db),
      audit,
      uploadDir,
    })
    const newsService = createNewsService({
      repository: createNewsRepository(database.db),
      mediaService,
      audit,
      jobQueue: { enqueueContentRevalidation: () => Promise.resolve() },
      siteUrl: env.APP_PUBLIC_URL,
    })
    const redirectsService = createRedirectsService({
      repository: createRedirectsRepository(database.db),
      audit,
    })

    const [existingCategory] = await database.db
      .select({
        id: schema.newsCategories.id,
        name: schema.newsCategories.name,
        slug: schema.newsCategories.slug,
      })
      .from(schema.newsCategories)
      .where(
        and(
          eq(schema.newsCategories.slug, CATEGORY_SLUG),
          isNull(schema.newsCategories.deletedAt),
        ),
      )
      .limit(1)
    const category =
      existingCategory ?? (await newsService.createCategory({ name: CATEGORY_NAME }))
    if (category.slug !== CATEGORY_SLUG) {
      throw new Error(`La categoría creada tiene slug inesperado: ${category.slug}`)
    }
    console.log(`[migración noticias] Categoría ${category.name} (${category.id}) lista.`)

    const existingManifest = await readExistingManifest(options.manifestPath)
    const entries: Record<string, NewsMigrationManifestEntry> = {}
    for (const item of prepared) {
      const previous = existingManifest?.news?.[item.wpId]
      entries[item.wpId] = {
        wpId: item.wpId,
        newsId: typeof previous?.newsId === 'string' ? previous.newsId : null,
        slug: item.slug,
        title: item.title,
        publishedAt: item.publishedAt,
        coverMediaId: item.coverMediaId,
        coverSource: item.coverSource,
        status:
          previous?.status === 'created' || previous?.status === 'existing'
            ? previous.status
            : 'pending',
        redirectStored: previous?.redirectStored === true,
        error: typeof previous?.error === 'string' ? previous.error : null,
        warnings: item.warnings,
        migratedAt: typeof previous?.migratedAt === 'string' ? previous.migratedAt : null,
      }
    }

    let createdCount = 0
    let existingCount = 0
    let failedCount = 0
    let redirectsCreated = 0
    let redirectsExisting = 0

    const buildManifest = () => ({
      version: 1,
      generatedAt: new Date().toISOString(),
      category: { id: category.id, name: category.name, slug: category.slug },
      totals: {
        prepared: prepared.length,
        created: createdCount,
        existing: existingCount,
        failed: failedCount,
        withCover,
        derivedCover: derived,
        withoutCover,
        redirectsCreated,
        redirectsExisting,
      },
      news: entries,
    })

    for (let index = 0; index < prepared.length; index += 1) {
      const item = prepared[index]
      if (item === undefined) continue
      const entry = entries[item.wpId]
      if (entry === undefined) continue

      try {
        const [existingNews] = await database.db
          .select({ id: schema.news.id })
          .from(schema.news)
          .where(and(eq(schema.news.slug, item.slug), isNull(schema.news.deletedAt)))
          .limit(1)

        if (existingNews !== undefined) {
          entry.newsId = existingNews.id
          entry.status = 'existing'
          entry.error = null
          entry.migratedAt = entry.migratedAt ?? new Date().toISOString()
          existingCount += 1
        } else {
          const created = await newsService.create(
            {
              title: item.title,
              slug: item.slug,
              ...(item.excerpt === null ? {} : { excerpt: item.excerpt }),
              bodyHtml: item.bodyHtml,
              images: item.images.map((mediaId) => ({ mediaId })),
              ...(item.coverMediaId === null ? {} : { coverMediaId: item.coverMediaId }),
              publishedAt: item.publishedAt,
              categoryIds: [category.id],
            },
            actor,
          )
          entry.newsId = created.id
          entry.status = 'created'
          entry.error = null
          entry.migratedAt = new Date().toISOString()
          createdCount += 1
        }

        const fromPath = `/${item.slug}`
        const toPath = `/noticias/${item.slug}`
        const [existingRedirect] = await database.db
          .select({ id: schema.redirects.id, toPath: schema.redirects.toPath })
          .from(schema.redirects)
          .where(and(eq(schema.redirects.fromPath, fromPath), isNull(schema.redirects.deletedAt)))
          .limit(1)
        if (existingRedirect !== undefined) {
          if (existingRedirect.toPath !== toPath) {
            entry.warnings = [
              ...entry.warnings,
              `La redirección ${fromPath} ya existía con destino ${existingRedirect.toPath}.`,
            ]
          } else {
            entry.redirectStored = true
            redirectsExisting += 1
          }
        } else {
          await redirectsService.create(
            {
              fromPath,
              toPath,
              statusCode: 301,
              reason: REDIRECT_REASON,
            },
            actor,
          )
          entry.redirectStored = true
          redirectsCreated += 1
        }
      } catch (error) {
        entry.status = 'failed'
        entry.error = error instanceof Error ? error.message : String(error)
        failedCount += 1
      }

      await saveManifest(options.manifestPath, buildManifest())
      if ((index + 1) % 10 === 0 || index === prepared.length - 1) {
        console.log(
          `[migración noticias] Procesadas ${index + 1}/${prepared.length}: creadas ${createdCount}, existentes ${existingCount}, fallidas ${failedCount}, redirecciones nuevas ${redirectsCreated}.`,
        )
      }
    }

    await saveManifest(options.manifestPath, buildManifest())
    console.log(
      `[migración noticias] Finalizado: ${createdCount} creadas, ${existingCount} existentes, ${failedCount} fallidas, ${redirectsCreated} redirecciones nuevas, ${redirectsExisting} existentes.`,
    )
    console.log(`[migración noticias] Manifiesto: ${options.manifestPath}`)
    if (failedCount > 0) process.exitCode = 1
  } finally {
    await database.close()
  }
}

main().catch((error: unknown) => {
  console.error(
    `[migración noticias] ${error instanceof Error ? error.message : 'No se pudo completar la migración.'}`,
  )
  process.exit(1)
})
