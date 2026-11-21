import type { SitemapEntry } from '@cpgmae/contracts/content'
import type { SitemapRepository } from './sitemap.repository.js'

export function createSitemapService({ repository }: { repository: SitemapRepository }) {
  return {
    list: async (): Promise<SitemapEntry[]> => {
      const rows = await repository.listPublished()
      const byUrl = new Map<string, Date>()
      for (const row of rows) {
        if (!row.loc.startsWith('/') || row.loc.includes('#')) continue
        const current = byUrl.get(row.loc)
        if (current === undefined || row.updatedAt > current) {
          byUrl.set(row.loc, row.updatedAt)
        }
      }
      return [...byUrl.entries()]
        .map(([loc, updatedAt]) => ({ loc, lastmod: updatedAt.toISOString() }))
        .sort((left, right) => left.loc.localeCompare(right.loc))
    },
  }
}

export type SitemapService = ReturnType<typeof createSitemapService>
