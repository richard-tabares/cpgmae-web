const baseUrl = (process.env.SITE_URL ?? process.env.BASE_URL ?? 'http://localhost:3000').replace(
  /\/$/,
  '',
)
const timeoutMs = 10_000

function extractLocations(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]).filter(Boolean)
}

function extractLinks(html) {
  const links = new Set()
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    links.add(match[1])
  }
  return links
}

function isCheckable(value) {
  return (
    value.length > 0 &&
    !value.startsWith('#') &&
    !value.startsWith('mailto:') &&
    !value.startsWith('tel:') &&
    !value.startsWith('javascript:') &&
    !value.startsWith('data:')
  )
}

async function fetchText(url, method = 'GET') {
  const response = await fetch(url, {
    method,
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'user-agent': 'cpgmae-link-checker/1.0' },
  })
  const text = method === 'GET' ? await response.text() : ''
  return { response, text }
}

async function main() {
  const sitemapUrl = `${baseUrl}/sitemap.xml`
  const sitemapResponse = await fetchText(sitemapUrl)
  if (!sitemapResponse.response.ok) {
    throw new Error(`No se pudo leer el sitemap: ${sitemapResponse.response.status}`)
  }

  const pages = extractLocations(sitemapResponse.text)
  const visited = new Set()
  const broken = []
  const checked = new Set()

  for (const page of pages) {
    visited.add(page)
    const pageUrl = new URL(page, baseUrl).toString()
    const { response, text } = await fetchText(pageUrl)
    if (!response.ok) {
      broken.push({ from: 'sitemap', to: page, status: response.status })
      continue
    }
    for (const raw of extractLinks(text)) {
      if (!isCheckable(raw)) continue
      const target = new URL(raw, pageUrl)
      if (target.origin !== new URL(baseUrl).origin) continue
      if (target.pathname.startsWith('/_next/') || target.pathname.startsWith('/api/')) continue
      target.hash = ''
      const targetUrl = target.toString()
      if (visited.has(target.pathname) || checked.has(targetUrl)) continue
      checked.add(targetUrl)
      const head = await fetchText(targetUrl, 'HEAD').catch(() => null)
      const status = head?.response.status ?? 0
      if (status >= 400 || status === 0) {
        broken.push({ from: page, to: target.pathname, status })
      }
    }
  }

  console.log(`[links] Páginas del sitemap: ${pages.length}`)
  console.log(`[links] Enlaces internos verificados: ${checked.size}`)
  if (broken.length > 0) {
    for (const item of broken) {
      console.error(`[links] ROTO ${item.status} ${item.from} -> ${item.to}`)
    }
    process.exit(1)
  }
  console.log('[links] Sin enlaces internos rotos.')
}

main().catch((error) => {
  console.error(`[links] Error: ${error.message}`)
  process.exit(1)
})
