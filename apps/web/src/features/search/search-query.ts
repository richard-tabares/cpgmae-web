import { searchQuerySchema } from '@cpgmae/contracts/search'
import type { QueryParams } from '@cpgmae/api-client'

export type SearchFormValues = {
  q: string
  type: string
  section: string
  year: string
  from: string
  to: string
}

export type SearchFormField = keyof SearchFormValues

export type SearchFieldErrors = Partial<Record<SearchFormField, string>>

export type SearchFormValidation =
  | { success: true; fieldErrors: SearchFieldErrors; message?: undefined }
  | { success: false; fieldErrors: SearchFieldErrors; message: string }

export const EMPTY_SEARCH_FORM_VALUES: SearchFormValues = {
  q: '',
  type: '',
  section: '',
  year: '',
  from: '',
  to: '',
}

export const SEARCH_PAGE_SIZE = 10

const FIELDS: SearchFormField[] = ['q', 'type', 'section', 'year', 'from', 'to']

const FALLBACK_ERRORS: Record<SearchFormField, string> = {
  q: 'Ingresa al menos dos caracteres o aplica un filtro.',
  type: 'Selecciona un tipo de contenido válido.',
  section: 'La sección seleccionada no es válida.',
  year: 'El año debe ser un número entero entre 1900 y 2100.',
  from: 'La fecha inicial no es válida.',
  to: 'La fecha final no es válida.',
}

function isSearchFormField(value: unknown): value is SearchFormField {
  return typeof value === 'string' && (FIELDS as string[]).includes(value)
}

export function readSearchFormValues(params: {
  get(name: string): string | null
}): SearchFormValues {
  return {
    q: params.get('q') ?? '',
    type: params.get('type') ?? '',
    section: params.get('section') ?? '',
    year: params.get('year') ?? '',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
  }
}

export function toSearchCandidate(values: SearchFormValues): Record<string, string> {
  const candidate: Record<string, string> = {}
  const q = values.q.trim()
  if (q.length > 0) candidate.q = q
  for (const field of FIELDS) {
    if (field === 'q') continue
    const value = values[field].trim()
    if (value.length > 0) candidate[field] = value
  }
  return candidate
}

export function validateSearchForm(values: SearchFormValues): SearchFormValidation {
  const parsed = searchQuerySchema.safeParse(toSearchCandidate(values))
  if (parsed.success) return { success: true, fieldErrors: {} }

  const fieldErrors: SearchFieldErrors = {}
  for (const issue of parsed.error.issues) {
    const key = issue.path[0]
    if (!isSearchFormField(key) || fieldErrors[key] !== undefined) continue
    fieldErrors[key] = issue.code === 'custom' ? issue.message : FALLBACK_ERRORS[key]
  }

  const firstIssue = parsed.error.issues[0]
  const message =
    firstIssue?.message ??
    Object.values(fieldErrors)[0] ??
    'Revisa los filtros de búsqueda antes de continuar.'

  return { success: false, fieldErrors, message }
}

export function buildSearchQuery(values: SearchFormValues, page: number): QueryParams {
  return {
    ...toSearchCandidate(values),
    page: Math.max(1, Math.floor(page)),
    pageSize: SEARCH_PAGE_SIZE,
  }
}
