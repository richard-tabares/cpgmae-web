export const SOCIAL_NETWORKS = [
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'twitter', label: 'X' },
] as const

export type SocialNetworkId = (typeof SOCIAL_NETWORKS)[number]['id']

export type SocialLinksValue = Record<SocialNetworkId, string>

export type SocialLinkEntry = {
  network: SocialNetworkId
  label: string
  url: string
}

function emptySocialLinks(): SocialLinksValue {
  return SOCIAL_NETWORKS.reduce(
    (links, network) => ({ ...links, [network.id]: '' }),
    {} as SocialLinksValue,
  )
}

export function normalizeSocialLinks(value: SocialLinksValue): SocialLinksValue {
  return SOCIAL_NETWORKS.reduce(
    (links, network) => ({ ...links, [network.id]: value[network.id].trim() }),
    {} as SocialLinksValue,
  )
}

export function readSocialLinks(value: unknown): SocialLinksValue {
  const links = emptySocialLinks()
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return links
  const record = value as Record<string, unknown>
  return SOCIAL_NETWORKS.reduce((result, network) => {
    const raw = record[network.id]
    if (typeof raw === 'string') result[network.id] = raw.trim()
    return result
  }, links)
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function socialLinkEntries(value: unknown): SocialLinkEntry[] {
  const links = readSocialLinks(value)
  return SOCIAL_NETWORKS.flatMap(({ id, label }) => {
    const url = links[id]
    if (url.length === 0 || !isHttpUrl(url)) return []
    return [{ network: id, label, url }]
  })
}
