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
import { searchTextExpression, searchYearExpression } from '../../core/search/query.js'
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

export type SearchMode = 'fulltext' | 'similarity' | 'filtered'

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

function rankExpression(filters: SearchFilters, mode: SearchMode): SQL<number> {
  if (mode === 'similarity' && filters.q !== undefined) {
    return sql<number>`similarity(
      immutable_unaccent(lower(${searchTextExpression(schema.searchDocuments)})),
      immutable_unaccent(lower(${filters.q}))
    )`
  }
  if (mode === 'fulltext' && filters.q !== undefined) {
    return sql<number>`ts_rank_cd(
      ${schema.searchDocuments.searchVector},
      websearch_to_tsquery('spanish', ${filters.q})
    )`
  }
  return sql<number>`0`
}

function highlightExpression(filters: SearchFilters, mode: SearchMode): SQL<string> {
  if (mode === 'fulltext' && filters.q !== undefined) {
    return sql<string>`ts_headline(
      'spanish',
      ${schema.searchDocuments.title} || ' ' || coalesce(${schema.searchDocuments.summary}, '') || ' ' || coalesce(${schema.searchDocuments.bodyText}, ''),
      websearch_to_tsquery('spanish', ${filters.q}),
      'StartSel=<mark>, StopSel=</mark>, MaxFragments=2, MinWords=8, MaxWords=24'
    )`
  }

  return sql<string>`coalesce(
    nullif(${schema.searchDocuments.summary}, ''),
    left(${schema.searchDocuments.bodyText}, 300),
    ${schema.searchDocuments.title},
    ''
  )`
}

export function createSearchRepository(db: NodePgDatabase<typeof schema>) {
  function whereClause(filters: SearchFilters, mode: SearchMode) {
    const conditions = [...visibilityConditions(), ...filterConditions(filters)]

    if (mode === 'fulltext' && filters.q !== undefined) {
      conditions.push(
        sql`${schema.searchDocuments.searchVector} @@ websearch_to_tsquery('spanish', ${filters.q})`,
      )
    }

    if (mode === 'similarity' && filters.q !== undefined) {
      conditions.push(
        sql`similarity(
          immutable_unaccent(lower(${searchTextExpression(schema.searchDocuments)})),
          immutable_unaccent(lower(${filters.q}))
        ) > 0.2`,
      )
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
      const rank = rankExpression(filters, mode)
      const order =
        mode === 'filtered'
          ? [
              sql`${schema.searchDocuments.publishedAt} desc nulls last`,
              asc(schema.searchDocuments.title),
            ]
          : [
              desc(rank),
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
            url: schema.searchDocuments.url,
            publishedAt: schema.searchDocuments.publishedAt,
            category: schema.searchDocuments.category,
            sectionCode: schema.searchDocuments.sectionCode,
            highlight: highlightExpression(filters, mode),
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
