export type SearchParams = Record<string, string | string[] | undefined>

export function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value
  const parsed = Number(raw ?? '1')
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
}

export function readParam(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value
  return raw === undefined || raw.length === 0 ? undefined : raw
}

export function readBool(value: string | string[] | undefined): boolean {
  return readParam(value) === 'true'
}

export function buildListHref(
  basePath: string,
  params: SearchParams,
  page?: number,
): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (key === 'page') continue
    const raw = Array.isArray(value) ? value[0] : value
    if (raw !== undefined && raw.length > 0) {
      search.set(key, raw)
    }
  }
  if (page !== undefined && page > 1) {
    search.set('page', String(page))
  }
  const query = search.toString()
  return query.length === 0 ? basePath : `${basePath}?${query}`
}
