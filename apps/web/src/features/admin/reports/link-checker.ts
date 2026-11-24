import { z } from 'zod'

export const brokenLinkSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  status: z.number().int().min(0),
})

export const linkCheckResultSchema = z.object({
  baseUrl: z.string().min(1),
  pagesScanned: z.number().int().min(0),
  linksChecked: z.number().int().min(0),
  brokenLinks: z.array(brokenLinkSchema),
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime(),
})

export type BrokenLink = z.infer<typeof brokenLinkSchema>
export type LinkCheckResult = z.infer<typeof linkCheckResultSchema>

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>

export type LinkCheckerOptions = {
  baseUrl: string
  fetchImpl?: FetchLike
  timeoutMs?: number
  maxPages?: number
  maxLinks?: number
  concurrency?: number
}

const DEFAULT_TIMEOUT_MS = 10_000
const DEFAULT_MAX_PAGES = 60
const DEFAULT_MAX_LINKS = 300
const DEFAULT_CONCURRENCY = 6

function extractLocations(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => match[1])
    .filter((value): value is string => value !== undefined && value.length > 0)
}

function extractLinks(html: string): string[] {
  return [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((value): value is string => value !== undefined)
}

function isCheckable(value: string): boolean {
  return (
    value.length > 0 &&
    !value.startsWith('#') &&
    !value.startsWith('mailto:') &&
    !value.startsWith('tel:') &&
    !value.startsWith('javascript:') &&
    !value.startsWith('data:')
  )
}

async function mapLimit<T, R>(
  values: T[],
  limit: number,
  callback: (value: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(values.length)
  let cursor = 0

  async function worker(): Promise<void> {
    while (cursor < values.length) {
      const index = cursor
      cursor += 1
      const value = values[index]
      if (value !== undefined) results[index] = await callback(value)
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, values.length) }, () => worker()),
  )
  return results
}

export async function checkLinks(options: LinkCheckerOptions): Promise<LinkCheckResult> {
  const baseUrl = new URL(options.baseUrl).origin
  const fetchImpl = options.fetchImpl ?? fetch
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const maxPages = options.maxPages ?? DEFAULT_MAX_PAGES
  const maxLinks = options.maxLinks ?? DEFAULT_MAX_LINKS
  const concurrency = options.concurrency ?? DEFAULT_CONCURRENCY
  const startedAt = new Date()

  async function fetchText(url: string, method: 'GET' | 'HEAD' = 'GET') {
    return fetchImpl(url, {
      method,
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'user-agent': 'cpgmae-link-checker/1.0' },
    })
  }

  async function statusFor(url: string): Promise<number> {
    try {
      let response = await fetchText(url, 'HEAD')
      if (response.status === 405 || response.status === 501) {
        response = await fetchText(url, 'GET')
      }
      return response.status
    } catch {
      return 0
    }
  }

  const sitemapUrl = `${baseUrl}/sitemap.xml`
  let sitemapResponse: Response
  try {
    sitemapResponse = await fetchText(sitemapUrl)
  } catch {
    throw new Error('No fue posible leer el sitemap del portal.')
  }
  if (!sitemapResponse.ok) {
    throw new Error(`No fue posible leer el sitemap (${sitemapResponse.status}).`)
  }

  const locations = extractLocations(await sitemapResponse.text()).slice(0, maxPages)
  const sitemapPaths = new Set<string>()
  for (const location of locations) {
    try {
      const url = new URL(location, baseUrl)
      if (url.origin === baseUrl) sitemapPaths.add(url.pathname)
    } catch {
      continue
    }
  }
  const checked = new Set<string>()
  const brokenLinks: BrokenLink[] = []

  await mapLimit(locations, concurrency, async (location) => {
    let pageUrl: string
    try {
      const url = new URL(location, baseUrl)
      if (url.origin !== baseUrl) return
      pageUrl = url.toString()
    } catch {
      return
    }

    let response: Response
    try {
      response = await fetchText(pageUrl)
    } catch {
      brokenLinks.push({ from: 'sitemap.xml', to: pageUrl, status: 0 })
      return
    }

    if (!response.ok) {
      brokenLinks.push({ from: 'sitemap.xml', to: pageUrl, status: response.status })
      return
    }

    const candidates = extractLinks(await response.text())
      .filter(isCheckable)
      .flatMap((raw) => {
        try {
          const target = new URL(raw, pageUrl)
          if (target.origin !== baseUrl) return []
          if (target.pathname.startsWith('/_next/') || target.pathname.startsWith('/api/')) return []
          target.hash = ''
          return [target]
        } catch {
          return []
        }
      })

    for (const target of candidates) {
      if (checked.size >= maxLinks) break
      if (sitemapPaths.has(target.pathname)) continue
      const targetUrl = target.toString()
      if (checked.has(targetUrl)) continue
      checked.add(targetUrl)
      const status = await statusFor(targetUrl)
      if (status >= 400 || status === 0) {
        brokenLinks.push({ from: pageUrl, to: targetUrl, status })
      }
    }
  })

  return {
    baseUrl,
    pagesScanned: locations.length,
    linksChecked: checked.size,
    brokenLinks: brokenLinks.sort(
      (left, right) =>
        left.from.localeCompare(right.from) ||
        left.to.localeCompare(right.to) ||
        left.status - right.status,
    ),
    startedAt: startedAt.toISOString(),
    finishedAt: new Date().toISOString(),
  }
}
