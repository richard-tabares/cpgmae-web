import type { Metadata } from 'next'
import Link from 'next/link'
import { searchQuerySchema } from '@cpgmae/contracts/search'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { SearchHighlight } from '@/components/content/search-highlight'
import { EmptyState } from '@/components/ui/empty-state'
import { Alert } from '@/components/ui/alert'
import { searchContent } from '@/lib/api/content'
import { searchSectionLabel, searchTypeLabel } from '@/lib/content-labels'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Buscar',
  path: '/buscar',
  noIndex: true,
})

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function value(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const raw = params[key]
  return typeof raw === 'string' && raw.length > 0 ? raw : undefined
}

function buildHref(params: Record<string, string | string[] | undefined>, page: number): string {
  const search = new URLSearchParams()
  for (const [key, raw] of Object.entries(params)) {
    if (key === 'page') continue
    if (typeof raw === 'string' && raw.length > 0) search.set(key, raw)
  }
  search.set('page', String(page))
  return `/buscar?${search.toString()}`
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const candidate = {
    ...(value(params, 'q') === undefined ? {} : { q: value(params, 'q') }),
    ...(value(params, 'type') === undefined ? {} : { type: value(params, 'type') }),
    ...(value(params, 'section') === undefined ? {} : { section: value(params, 'section') }),
    ...(value(params, 'category') === undefined ? {} : { category: value(params, 'category') }),
    ...(value(params, 'year') === undefined ? {} : { year: value(params, 'year') }),
    ...(value(params, 'from') === undefined ? {} : { from: value(params, 'from') }),
    ...(value(params, 'to') === undefined ? {} : { to: value(params, 'to') }),
    page: value(params, 'page') ?? '1',
    pageSize: 20,
  }
  const parsed = searchQuerySchema.safeParse(candidate)
  const response = parsed.success
    ? await searchContent({
        ...parsed.data,
        type: parsed.data.type?.join(','),
      }).catch(() => null)
    : null
  const items = response?.data.items ?? []
  const facets = response?.data.facets
  const hasQuery = parsed.success

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Buscar' }]} />
      <PageHeader
        title="Buscar en el portal"
        description="Encuentra noticias, páginas, normas, contratos, proyectos y datasets."
      />
      <form
        method="get"
        className="grid gap-3 rounded-md border border-border bg-surface p-4 md:grid-cols-2 lg:grid-cols-4"
      >
        <label className="flex flex-col gap-1 font-body text-body font-semibold lg:col-span-2">
          Texto
          <input
            name="q"
            type="search"
            defaultValue={value(params, 'q')}
            minLength={2}
            className="min-h-11 rounded-md border border-border-control bg-background px-3 py-2 font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 font-body text-body font-semibold">
          Tipo
          <select
            name="type"
            defaultValue={value(params, 'type')}
            className="min-h-11 rounded-md border border-border-control bg-background px-3 py-2 font-normal"
          >
            <option value="">Todos</option>
            {facets?.type.map((facet) => (
              <option key={facet.value} value={facet.value}>
                {searchTypeLabel(facet.value)} ({facet.count})
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-body text-body font-semibold">
          Sección
          <select
            name="section"
            defaultValue={value(params, 'section')}
            className="min-h-11 rounded-md border border-border-control bg-background px-3 py-2 font-normal"
          >
            <option value="">Todas</option>
            {facets?.section.map((facet) => (
              <option key={facet.code} value={facet.code}>
                {searchSectionLabel(facet.code)} ({facet.count})
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-body text-body font-semibold">
          Año
          <input
            name="year"
            type="number"
            min="1900"
            max="2100"
            defaultValue={value(params, 'year')}
            className="min-h-11 rounded-md border border-border-control bg-background px-3 py-2 font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 font-body text-body font-semibold">
          Desde
          <input
            name="from"
            type="date"
            defaultValue={value(params, 'from')}
            className="min-h-11 rounded-md border border-border-control bg-background px-3 py-2 font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 font-body text-body font-semibold">
          Hasta
          <input
            name="to"
            type="date"
            defaultValue={value(params, 'to')}
            className="min-h-11 rounded-md border border-border-control bg-background px-3 py-2 font-normal"
          />
        </label>
        <button
          type="submit"
          className="min-h-11 self-end rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse"
        >
          Buscar
        </button>
      </form>

      {!hasQuery ? (
        <Alert
          variant="info"
          title="Escribe al menos dos caracteres o aplica un filtro para buscar."
        />
      ) : response === null ? (
        <Alert
          variant="error"
          title="No fue posible completar la búsqueda. Reintenta en unos minutos."
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No se encontraron resultados"
          description="Prueba con otras palabras o limpia los filtros."
          action={
            <Link
              href="/buscar"
              className="font-body text-body font-semibold text-link hover:underline"
            >
              Limpiar búsqueda
            </Link>
          }
        />
      ) : (
        <>
          <p className="font-body text-body text-muted" aria-live="polite">
            {response.meta.total} resultados encontrados.
          </p>
          <ul className="flex flex-col gap-4">
            {items.map((item) => (
              <li
                key={`${item.type}-${item.id}`}
                className="rounded-md border border-border bg-background p-4"
              >
                <p className="font-body text-body text-muted">
                  {searchTypeLabel(item.type)} ·{' '}
                  {item.section === null ? 'Sin sección' : searchSectionLabel(item.section.code)} ·{' '}
                  {formatDate(item.publishedAt)}
                </p>
                <h2 className="font-heading text-h3 font-bold text-foreground">
                  <Link href={item.url} className="hover:underline focus-visible:focus-ring">
                    {item.title}
                  </Link>
                </h2>
                {item.summary === null ? null : (
                  <p className="font-body text-body text-muted">{item.summary}</p>
                )}
                {item.highlight.length === 0 ? null : (
                  <p className="font-body text-body text-foreground">
                    <SearchHighlight text={item.highlight} />
                  </p>
                )}
              </li>
            ))}
          </ul>
          {response.meta.totalPages > 1 ? (
            <nav aria-label="Paginación de búsqueda" className="flex items-center justify-between">
              {response.meta.page > 1 ? (
                <Link
                  href={buildHref(params, response.meta.page - 1)}
                  className="font-body text-body font-semibold text-link hover:underline"
                >
                  Anterior
                </Link>
              ) : (
                <span />
              )}
              <span className="font-body text-body text-muted">
                Página {response.meta.page} de {response.meta.totalPages}
              </span>
              {response.meta.page < response.meta.totalPages ? (
                <Link
                  href={buildHref(params, response.meta.page + 1)}
                  className="font-body text-body font-semibold text-link hover:underline"
                >
                  Siguiente
                </Link>
              ) : (
                <span />
              )}
            </nav>
          ) : null}
        </>
      )}
    </div>
  )
}
