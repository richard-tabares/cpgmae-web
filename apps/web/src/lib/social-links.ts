const NETWORK_LABELS: Record<string, string> = {
  'facebook.com': 'Facebook',
  'instagram.com': 'Instagram',
  'x.com': 'X',
  'twitter.com': 'X',
  'youtube.com': 'YouTube',
  'youtu.be': 'YouTube',
  'linkedin.com': 'LinkedIn',
  'tiktok.com': 'TikTok',
}

export type SocialLinkEntry = {
  url: string
  label: string
  accessibleName: string
}

function parseSocialUrl(url: string): URL | null {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    return parsed
  } catch {
    return null
  }
}

function normalizedHost(parsed: URL): string {
  return parsed.hostname.replace(/^www\./i, '').toLowerCase()
}

export function socialLinkLabel(url: string): string {
  const parsed = parseSocialUrl(url)
  if (parsed === null) return 'Red social oficial'
  const host = normalizedHost(parsed)
  if (host.length === 0) return 'Red social oficial'
  return NETWORK_LABELS[host] ?? host
}

export function socialLinkEntries(urls: string[]): SocialLinkEntry[] {
  const base = urls.map((url) => ({ url, label: socialLinkLabel(url) }))
  const labelCounts = new Map<string, number>()
  for (const entry of base) {
    labelCounts.set(entry.label, (labelCounts.get(entry.label) ?? 0) + 1)
  }

  const usedNames = new Map<string, number>()
  return base.map((entry) => {
    const total = labelCounts.get(entry.label) ?? 1
    if (total === 1) {
      return { ...entry, accessibleName: entry.label }
    }

    const parsed = parseSocialUrl(entry.url)
    let accessibleName = `${entry.label} (${parsed === null ? 'sin URL válida' : `${normalizedHost(parsed)}${parsed.pathname === '/' ? '' : parsed.pathname}`})`
    const used = usedNames.get(accessibleName) ?? 0
    usedNames.set(accessibleName, used + 1)
    if (used > 0) accessibleName = `${accessibleName} ${used + 1}`
    return { ...entry, accessibleName }
  })
}
