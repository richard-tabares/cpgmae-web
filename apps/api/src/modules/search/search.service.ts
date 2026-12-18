import { SEARCH_CONTENT_TYPES } from '@cpgmae/contracts/search'
import type {
  SearchContentType,
  SearchData,
  SearchFacets,
  SearchQuery,
  SearchResult,
} from '@cpgmae/contracts/search'
import type { PaginationMeta } from '@cpgmae/contracts'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import {
  buildSearchHighlight,
  sanitizeSearchHighlight,
  searchSection,
  splitSearchTerms,
} from '../../core/search/query.js'
import type { SearchFilters, SearchMode } from './search.repository.js'
import type { createSearchRepository } from './search.repository.js'

type SearchRepository = ReturnType<typeof createSearchRepository>
type ResultRow = Awaited<ReturnType<SearchRepository['search']>>['rows'][number]
type FacetRows = Awaited<ReturnType<SearchRepository['facets']>>

const EMPTY_FACETS: SearchFacets = {
  type: [],
  section: [],
  category: [],
  year: [],
}

function isContentType(value: string): value is SearchContentType {
  return (SEARCH_CONTENT_TYPES as readonly string[]).includes(value)
}

function toFilters(query: SearchQuery): SearchFilters {
  return {
    q: query.q,
    types: query.type,
    section: query.section,
    category: query.category,
    year: query.year,
    from: query.from,
    to: query.to,
  }
}

function toResult(row: ResultRow, terms: string[]): SearchResult {
  return {
    id: row.id,
    contentId: row.contentId,
    type: isContentType(row.type) ? row.type : 'page',
    title: row.title,
    summary: row.summary,
    url: row.url,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    category: row.category,
    section: searchSection(row.sectionCode),
    highlight: sanitizeSearchHighlight(
      buildSearchHighlight({
        title: row.title,
        summary: row.summary,
        bodyText: row.bodyText,
        terms,
      }),
    ),
  }
}

function toFacets(rows: FacetRows): SearchFacets {
  return {
    type: rows.types
      .filter((row) => isContentType(row.value))
      .map((row) => ({
        value: row.value as SearchContentType,
        count: Number(row.total),
      })),
    section: rows.sections.flatMap((row) => {
      const section = searchSection(row.code)
      return section === null ? [] : [{ ...section, count: Number(row.total) }]
    }),
    category: rows.categories.map((row) => ({
      value: row.value ?? '',
      count: Number(row.total),
    })),
    year: rows.years.map((row) => ({
      value: String(row.value),
      count: Number(row.total),
    })),
  }
}

export function createSearchService({ repository }: { repository: SearchRepository }) {
  async function run(filters: SearchFilters, mode: SearchMode, query: SearchQuery) {
    return repository.search({
      filters,
      mode,
      offset: paginationOffset(query),
      limit: query.pageSize,
    })
  }

  return {
    search: async (query: SearchQuery): Promise<{ data: SearchData; meta: PaginationMeta }> => {
      const filters = toFilters(query)
      const mode: SearchMode = query.q === undefined ? 'filtered' : 'partial'
      const terms = query.q === undefined ? [] : splitSearchTerms(query.q)
      const result = await run(filters, mode, query)

      const meta = paginationMeta(query, result.total)
      if (result.total === 0) {
        return { data: { items: [], facets: EMPTY_FACETS }, meta }
      }

      const facets = await repository.facets(filters, mode)

      return {
        data: {
          items: result.rows.map((row) => toResult(row, terms)),
          facets: toFacets(facets),
        },
        meta,
      }
    },
  }
}

export type SearchService = ReturnType<typeof createSearchService>
