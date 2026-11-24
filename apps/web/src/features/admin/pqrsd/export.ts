export type PqrsdExportFilters = {
  status?: string
  type?: string
  assignedTo?: string
  dueBefore?: string
  from?: string
  to?: string
  q?: string
}

export function buildPqrsdExportHref(filters: PqrsdExportFilters): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value.length > 0) params.set(key, value)
  }
  const query = params.toString()
  return `/api/v1/admin/pqrsd/reports/export.csv${query.length === 0 ? '' : `?${query}`}`
}
