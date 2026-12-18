import { SEARCH_CONTENT_TYPES } from '@cpgmae/contracts/search'
import type { SearchContentType } from '@cpgmae/contracts/search'
import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lte,
  ne,
  or,
  sql,
} from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { SQL } from 'drizzle-orm'
import {
  escapeLikePattern,
  normalizeSearchText,
  searchTextExpression,
  searchYearExpression,
  splitSearchTerms,
} from '../../core/search/query.js'
import * as schema from '../../db/schema/index.js'

export type SearchFilters = {
  q?: string
  types?: SearchContentType[]
  section?: string
  category?: string
  year?: number
  from?: string
  to?: string
}

export type SearchMode = 'partial' | 'filtered'

function publicDocumentCondition(documents: typeof schema.searchDocuments): SQL {
  return sql`exists (
    select 1
    from ${schema.documents} as document
    inner join ${schema.media} as media on media.id = document.media_id
    where document.id = ${documents.contentId}
      and document.deleted_at is null
      and media.deleted_at is null
      and media.visibility = 'public'
  )`
}

function filterConditions(filters: SearchFilters): SQL[] {
  const conditions: SQL[] = []

  if (filters.types !== undefined) {
    conditions.push(inArray(schema.searchDocuments.contentType, filters.types))
  }
  if (filters.section !== undefined) {
    conditions.push(eq(schema.searchDocuments.sectionCode, filters.section))
  }
  if (filters.category !== undefined) {
    conditions.push(eq(schema.searchDocuments.category, filters.category))
  }
  if (filters.year !== undefined) {
    conditions.push(sql`${searchYearExpression(schema.searchDocuments)} = ${filters.year}`)
  }
  if (filters.from !== undefined) {
    conditions.push(sql`${schema.searchDocuments.publishedAt} >= ${filters.from}::date`)
  }
  if (filters.to !== undefined) {
    conditions.push(
      sql`${schema.searchDocuments.publishedAt} < (${filters.to}::date + interval '1 day')`,
    )
  }

  return conditions
}

function visibilityConditions(): SQL[] {
  return [
    inArray(schema.searchDocuments.contentType, SEARCH_CONTENT_TYPES),
    or(
      isNull(schema.searchDocuments.publishedAt),
      lte(schema.searchDocuments.publishedAt, new Date()),
    ) as SQL,
    or(
      ne(schema.searchDocuments.contentType, 'document'),
      publicDocumentCondition(schema.searchDocuments),
    ) as SQL,
  ]
}

function likePattern(term: string): string {
  return `%${escapeLikePattern(normalizeSearchText(term))}%`
}

function foldedTextExpression(): SQL<string> {
  return sql<string>`immutable_unaccent(lower(${searchTextExpression(schema.searchDocuments)}))`
}

function foldedTitleExpression(): SQL<string> {
  return sql<string>`immutable_unaccent(lower(${schema.searchDocuments.title}))`
}

function searchTerms(filters: SearchFilters, mode: SearchMode): string[] {
  if (mode !== 'partial' || filters.q === undefined) return []
  return splitSearchTerms(filters.q)
}

function matchCountExpression(expression: SQL<string>, terms: string[]): SQL<number> {
  if (terms.length === 0) return sql<number>`0`

  const matches = terms.map(
    (term) => sql`case when ${expression} like ${likePattern(term)} then 1 else 0 end`,
  )

  return sql<number>`(${sql.join(matches, sql` + `)})`
}

export function createSearchRepository(db: NodePgDatabase<typeof schema>) {
  function whereClause(filters: SearchFilters, mode: SearchMode) {
    const conditions = [...visibilityConditions(), ...filterConditions(filters)]

    if (mode === 'partial' && filters.q !== undefined) {
      const terms = searchTerms(filters, mode)
      if (terms.length === 0) {
        conditions.push(sql`false`)
      } else {
        const text = foldedTextExpression()
        conditions.push(or(...terms.map((term) => sql`${text} like ${likePattern(term)}`)) as SQL)
      }
    }

    return and(...conditions) as SQL
  }

  return {
    search: async ({
      filters,
      mode,
      offset,
      limit,
    }: {
      filters: SearchFilters
      mode: SearchMode
      offset: number
      limit: number
    }) => {
      const where = whereClause(filters, mode)
      const terms = searchTerms(filters, mode)
      const order =
        mode === 'filtered'
          ? [
              sql`${schema.searchDocuments.publishedAt} desc nulls last`,
              asc(schema.searchDocuments.title),
            ]
          : [
              desc(matchCountExpression(foldedTitleExpression(), terms)),
              desc(matchCountExpression(foldedTextExpression(), terms)),
              sql`${schema.searchDocuments.publishedAt} desc nulls last`,
              asc(schema.searchDocuments.title),
            ]

      const [rows, totalRow] = await Promise.all([
        db
          .select({
            id: schema.searchDocuments.id,
            contentId: schema.searchDocuments.contentId,
            type: schema.searchDocuments.contentType,
            title: schema.searchDocuments.title,
            summary: schema.searchDocuments.summary,
            bodyText: schema.searchDocuments.bodyText,
            url: schema.searchDocuments.url,
            publishedAt: schema.searchDocuments.publishedAt,
            category: schema.searchDocuments.category,
            sectionCode: schema.searchDocuments.sectionCode,
          })
          .from(schema.searchDocuments)
          .where(where)
          .orderBy(...order)
          .limit(limit)
          .offset(offset),
        db.select({ total: count() }).from(schema.searchDocuments).where(where),
      ])

      return { rows, total: Number(totalRow[0]?.total ?? 0) }
    },
    facets: async (filters: SearchFilters, mode: SearchMode) => {
      const where = whereClause(filters, mode)
      const year = searchYearExpression(schema.searchDocuments)

      const [types, sections, categories, years] = await Promise.all([
        db
          .select({ value: schema.searchDocuments.contentType, total: count() })
          .from(schema.searchDocuments)
          .where(where)
          .groupBy(schema.searchDocuments.contentType)
          .orderBy(desc(count())),
        db
          .select({ code: schema.searchDocuments.sectionCode, total: count() })
          .from(schema.searchDocuments)
          .where(and(where, isNotNull(schema.searchDocuments.sectionCode)))
          .groupBy(schema.searchDocuments.sectionCode)
          .orderBy(desc(count())),
        db
          .select({ value: schema.searchDocuments.category, total: count() })
          .from(schema.searchDocuments)
          .where(
            and(
              where,
              isNotNull(schema.searchDocuments.category),
              ne(schema.searchDocuments.category, ''),
            ),
          )
          .groupBy(schema.searchDocuments.category)
          .orderBy(desc(count())),
        db
          .select({ value: year, total: count() })
          .from(schema.searchDocuments)
          .where(and(where, isNotNull(year)))
          .groupBy(year)
          .orderBy(desc(year)),
      ])

      return { types, sections, categories, years }
    },
  }
}

export type SearchRepository = ReturnType<typeof createSearchRepository>
