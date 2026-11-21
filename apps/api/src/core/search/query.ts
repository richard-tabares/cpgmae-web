import { SEARCH_SECTION_NAMES } from '@cpgmae/contracts/search'
import type { SearchSection } from '@cpgmae/contracts/search'
import { sql } from 'drizzle-orm'
import type { SQL } from 'drizzle-orm'
import sanitizeHtml from 'sanitize-html'
import type * as schema from '../../db/schema/index.js'

export function searchYearExpression(documents: typeof schema.searchDocuments): SQL<number | null> {
  return sql<number | null>`coalesce(
    date_part('year', ${documents.publishedAt})::int,
    case
      when ${documents.contentType} = 'budget'
        then substring(${documents.url} from '/presupuesto/([0-9]{4})')::int
    end
  )`
}

export function searchTextExpression(documents: typeof schema.searchDocuments): SQL<string> {
  return sql<string>`coalesce(${documents.title}, '') || ' ' || coalesce(${documents.summary}, '') || ' ' || coalesce(${documents.bodyText}, '')`
}

export function searchSection(code: string | null): SearchSection | null {
  if (code === null) return null
  const known = SEARCH_SECTION_NAMES[code as keyof typeof SEARCH_SECTION_NAMES]
  return { code, name: known ?? code }
}

export function sanitizeSearchHighlight(value: string): string {
  return sanitizeHtml(value, {
    allowedTags: ['mark'],
    allowedAttributes: {},
    disallowedTagsMode: 'discard',
  }).trim()
}
