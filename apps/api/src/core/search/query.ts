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

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function splitSearchTerms(query: string): string[] {
  return query
    .trim()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 0)
}

export function escapeLikePattern(term: string): string {
  return term.replace(/[\\%_]/g, '\\$&')
}

type FoldedText = {
  text: string
  origins: number[]
}

type TextMatch = {
  start: number
  end: number
}

function foldText(value: string): FoldedText {
  let text = ''
  const origins: number[] = []
  let offset = 0

  for (const character of value) {
    const folded = normalizeSearchText(character)
    for (let index = 0; index < folded.length; index += 1) {
      origins.push(offset)
    }
    text += folded
    offset += character.length
  }

  origins.push(value.length)
  return { text, origins }
}

function findTextMatches(value: string, terms: string[]): TextMatch[] {
  const folded = foldText(value)
  const matches: TextMatch[] = []

  for (const term of terms) {
    if (term.length === 0) continue
    let cursor = 0

    while (cursor <= folded.text.length - term.length) {
      const position = folded.text.indexOf(term, cursor)
      if (position === -1) break

      const start = folded.origins[position] ?? 0
      const end = folded.origins[position + term.length] ?? value.length
      if (end > start) matches.push({ start, end })
      cursor = position + Math.max(term.length, 1)
    }
  }

  matches.sort((left, right) => left.start - right.start || right.end - left.end)

  const merged: TextMatch[] = []
  for (const match of matches) {
    const last = merged[merged.length - 1]
    if (last !== undefined && match.start <= last.end) {
      last.end = Math.max(last.end, match.end)
    } else {
      merged.push({ ...match })
    }
  }

  return merged
}

function wrapMatches(value: string, matches: TextMatch[]): string {
  let result = ''
  let cursor = 0

  for (const match of matches) {
    if (match.start > cursor) result += value.slice(cursor, match.start)
    result += `<mark>${value.slice(match.start, match.end)}</mark>`
    cursor = match.end
  }

  result += value.slice(cursor)
  return result
}

const SNIPPET_LENGTH = 300
const SNIPPET_LEAD = 80

export function buildSearchHighlight({
  title,
  summary,
  bodyText,
  terms,
}: {
  title: string
  summary: string | null
  bodyText: string
  terms: string[]
}): string {
  const normalizedTerms = terms
    .map((term) => normalizeSearchText(term))
    .filter((term) => term.length > 0)
  const sources = [summary ?? '', bodyText, title]
  const matchingSource =
    normalizedTerms.length === 0
      ? undefined
      : sources.find((source) => findTextMatches(source, normalizedTerms).length > 0)

  if (matchingSource === undefined) {
    const fallback = summary?.trim() || bodyText.trim() || title.trim()
    return fallback.slice(0, SNIPPET_LENGTH)
  }

  const matches = findTextMatches(matchingSource, normalizedTerms)
  const first = matches[0]
  const start = Math.max(0, (first?.start ?? 0) - SNIPPET_LEAD)
  const end = Math.min(
    matchingSource.length,
    Math.max(start + SNIPPET_LENGTH, (first?.end ?? 0) + 40),
  )
  const snippet = matchingSource.slice(start, end)

  return wrapMatches(snippet, findTextMatches(snippet, normalizedTerms)).trim()
}
