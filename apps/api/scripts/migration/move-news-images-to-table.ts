import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { and, asc, count, eq, isNull } from 'drizzle-orm'
import { loadEnv } from '../../src/config/env.js'
import { loadEnvFile } from '../../src/config/env-file.js'
import { richTextToPlainText, sanitizeRichText } from '../../src/core/content/sanitize.js'
import { createDatabase } from '../../src/db/client.js'
import * as schema from '../../src/db/schema/index.js'
import { createLogger } from '../../src/lib/logger.js'
import { createAuditService } from '../../src/modules/auth/audit.js'
import { createMediaRepository } from '../../src/modules/media/media.repository.js'
import { createMediaService } from '../../src/modules/media/media.service.js'
import { createNewsRepository } from '../../src/modules/news/news.repository.js'
import { createNewsService } from '../../src/modules/news/news.service.js'
import { ensureUploadDir } from '../../src/storage/upload-dir.js'

const REPO_ROOT = resolve(fileURLToPath(new URL('../../../../', import.meta.url)))
const NEWS_MANIFEST_PATH = resolve(REPO_ROOT, 'var/migration/news-migration-manifest.json')
const OUTPUT_MANIFEST_PATH = resolve(REPO_ROOT, 'var/migration/news-images-cleanup-manifest.json')

type CliOptions = {
  apply: boolean
  outputPath: string
}

type CleanupEntry = {
  newsId: string
  wpId: string
  slug: string
  title: string
  status: 'pending' | 'updated' | 'already-clean' | 'skipped' | 'failed'
  imagesFound: number
  imagesSaved: number
  error: string | null
  warnings: string[]
  updatedAt: string | null
}

type CleanupManifest = {
  version: 1
  generatedAt: string
  totals: {
    news: number
    updated: number
    alreadyClean: number
    skipped: number
    failed: number
    imagesSaved: number
  }
  news: Record<string, CleanupEntry>
}

function parseArgs(argv: string[]): CliOptions {
  const manifestIndex = argv.indexOf('--manifest')
  const outputPath =
    manifestIndex >= 0 && argv[manifestIndex + 1] !== undefined
      ? resolve(REPO_ROOT, argv[manifestIndex + 1] ?? '')
      : OUTPUT_MANIFEST_PATH
  return { apply: argv.includes('--apply'), outputPath }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function extractMediaIds(html: string): string[] {
  const mediaIds: string[] = []
  const regex = /<img\b[^>]*\bsrc\s*=\s*["']\/api\/v1\/media\/([0-9a-fA-F-]+)["']/g
  for (const match of html.matchAll(regex)) {
    const mediaId = match[1]
    if (mediaId === undefined) continue
    if (!mediaIds.includes(mediaId)) mediaIds.push(mediaId)
  }
  return mediaIds
}

function removeEmbeddedImages(html: string): { html: string; found: number } {
  const extracted = extractMediaIds(html)
  let cleaned = html
  cleaned = cleaned.replaceAll(/<a\b[^>]*>\s*<figure\b[^>]*>[\s\S]*?<\/figure>\s*<\/a>/gi, '')
  cleaned = cleaned.replaceAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/gi, '')
  cleaned = cleaned.replaceAll(/<img\b[^>]*>/gi, '')
  cleaned = cleaned.replaceAll(/<a\b[^>]*>\s*<\/a>/gi, '')
  cleaned = cleaned.replaceAll(/<p\b[^>]*>(?:\s|&nbsp;)*<\/p>/gi, '')
  cleaned = sanitizeRichText(cleaned)
  return { html: cleaned, found: extracted.length }
}

async function readNewsManifest(): Promise<Record<string, { wpId: string; newsId?: string | null }>> {
  if (!existsSync(NEWS_MANIFEST_PATH)) return {}
  try {
    const parsed: unknown = JSON.parse(await readFile(NEWS_MANIFEST_PATH, 'utf8'))
    if (typeof parsed !== 'object' || parsed === null) return {}
    const news = (parsed as { news?: unknown }).news
    return typeof news === 'object' && news !== null
      ? (news as Record<string, { wpId: string; newsId?: string | null }>)
      : {}
  } catch {
    return {}
  }
}

async function saveManifest(path: string, manifest: CleanupManifest): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2))
  loadEnvFile()
  const env = loadEnv()
  const uploadDir = await ensureUploadDir(env.UPLOAD_DIR)
  const logger = createLogger({ ...env, LOG_LEVEL: 'warn' })
  const database = createDatabase(env.DATABASE_URL, { logger })
  const newsManifest = await readNewsManifest()
  const wpIdByNewsId = new Map<string, string>()
  for (const entry of Object.values(newsManifest)) {
    if (typeof entry.newsId === 'string') wpIdByNewsId.set(entry.newsId, entry.wpId)
  }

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
      requestId: 'migration-news-images-cleanup',
      userAgent: 'migration-news-images-cleanup-script',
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

    const rows = await database.db
      .select({
        id: schema.news.id,
        title: schema.news.title,
        slug: schema.news.slug,
        bodyHtml: schema.news.bodyHtml,
      })
      .from(schema.news)
      .where(isNull(schema.news.deletedAt))
      .orderBy(asc(schema.news.createdAt))

    const entries: Record<string, CleanupEntry> = {}
    const prepared = rows.map((row) => {
      const extracted = extractMediaIds(row.bodyHtml)
      const slug = row.slug
      const wpId = wpIdByNewsId.get(row.id) ?? ''
      const entry: CleanupEntry = {
        newsId: row.id,
        wpId,
        slug,
        title: row.title,
        status: 'pending',
        imagesFound: extracted.length,
        imagesSaved: 0,
        error: null,
        warnings: [],
        updatedAt: null,
      }
      entries[row.id] = entry
      return { row, extracted, entry }
    })

    const totalImagesFound = prepared.reduce((sum, item) => sum + item.extracted.length, 0)
    const withImages = prepared.filter((item) => item.extracted.length > 0).length
    console.log(
      `[migración imágenes noticias] ${prepared.length} noticias revisadas; ${withImages} con imágenes incrustadas; ${totalImagesFound} imágenes a mover a news_images.`,
    )

    if (!options.apply) {
      const manifest: CleanupManifest = {
        version: 1,
        generatedAt: new Date().toISOString(),
        totals: {
          news: prepared.length,
          updated: 0,
          alreadyClean: prepared.length - withImages,
          skipped: 0,
          failed: 0,
          imagesSaved: 0,
        },
        news: entries,
      }
      await saveManifest(options.outputPath, manifest)
      console.log('[migración imágenes noticias] Ejecución en seco. Usa --apply para actualizar las noticias.')
      console.log(`[migración imágenes noticias] Manifiesto: ${options.outputPath}`)
      return
    }

    let updatedCount = 0
    let alreadyClean = 0
    let skipped = 0
    let failedCount = 0
    let savedImages = 0

    for (let index = 0; index < prepared.length; index += 1) {
      const item = prepared[index]
      if (item === undefined) continue
      const { row, extracted, entry } = item
      try {
        const [existingImagesRow] = await database.db
          .select({ total: count() })
          .from(schema.newsImages)
          .where(eq(schema.newsImages.newsId, row.id))
        const existingImages = existingImagesRow?.total ?? 0

        if (extracted.length === 0) {
          if (existingImages > 0) {
            entry.status = 'already-clean'
            entry.imagesSaved = existingImages
            alreadyClean += 1
          } else {
            entry.status = 'skipped'
            skipped += 1
          }
        } else {
          const cleaned = removeEmbeddedImages(row.bodyHtml)
          let bodyHtml = cleaned.html
          let bodyText = richTextToPlainText(bodyHtml)
          if (bodyText.length === 0) {
            bodyHtml = sanitizeRichText(`<p>${escapeHtml(row.title)}</p>\n${bodyHtml}`)
            bodyText = richTextToPlainText(bodyHtml)
            entry.warnings.push('El cuerpo quedó vacío tras retirar las imágenes; se agregó el título.')
          }
          if (bodyHtml.length > 100_000) {
            throw new Error(`El cuerpo limpio supera 100000 caracteres (${bodyHtml.length}).`)
          }
          await newsService.update(
            row.id,
            {
              bodyHtml,
              images: extracted.map((mediaId) => ({ mediaId })),
            },
            actor,
          )
          entry.status = 'updated'
          entry.imagesSaved = extracted.length
          entry.updatedAt = new Date().toISOString()
          updatedCount += 1
          savedImages += extracted.length
        }
      } catch (error) {
        entry.status = 'failed'
        entry.error = error instanceof Error ? error.message : String(error)
        failedCount += 1
      }

      const manifest: CleanupManifest = {
        version: 1,
        generatedAt: new Date().toISOString(),
        totals: {
          news: prepared.length,
          updated: updatedCount,
          alreadyClean,
          skipped,
          failed: failedCount,
          imagesSaved: savedImages,
        },
        news: entries,
      }
      await saveManifest(options.outputPath, manifest)
      if ((index + 1) % 10 === 0 || index === prepared.length - 1) {
        console.log(
          `[migración imágenes noticias] Procesadas ${index + 1}/${prepared.length}: actualizadas ${updatedCount}, ya limpias ${alreadyClean}, omitidas ${skipped}, fallidas ${failedCount}.`,
        )
      }
    }

    await saveManifest(options.outputPath, {
      version: 1,
      generatedAt: new Date().toISOString(),
      totals: {
        news: prepared.length,
        updated: updatedCount,
        alreadyClean,
        skipped,
        failed: failedCount,
        imagesSaved: savedImages,
      },
      news: entries,
    })
    console.log(
      `[migración imágenes noticias] Finalizado: ${updatedCount} actualizadas, ${alreadyClean} ya limpias, ${skipped} omitidas, ${failedCount} fallidas; ${savedImages} imágenes movidas a news_images.`,
    )
    console.log(`[migración imágenes noticias] Manifiesto: ${options.outputPath}`)
    if (failedCount > 0) process.exitCode = 1
  } finally {
    await database.close()
  }
}

main().catch((error: unknown) => {
  console.error(
    `[migración imágenes noticias] ${error instanceof Error ? error.message : 'No se pudo completar la limpieza.'}`,
  )
  process.exit(1)
})
