import type { Metadata } from 'next'
import Link from 'next/link'
import type { Norm } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getNorms } from '@/lib/api/content'
import { NORM_TYPE_LABELS, NORM_VALIDITY_LABELS, labelFor } from '@/lib/content-labels'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Normatividad', path: '/normatividad' })

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function value(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const raw = params[key]
  return typeof raw === 'string' && raw.length > 0 ? raw : undefined
}

export default async function NormsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const query = {
    ...(value(params, 'q') === undefined ? {} : { q: value(params, 'q') }),
    ...(value(params, 'type') === undefined ? {} : { type: value(params, 'type') }),
    ...(value(params, 'year') === undefined ? {} : { year: value(params, 'year') }),
    ...(value(params, 'validityStatus') === undefined
      ? {}
      : { validityStatus: value(params, 'validityStatus') }),
    page: value(params, 'page') ?? '1',
    pageSize: 20,
  }
  const result = await getNorms(query).catch(() => null)
  const norms = (result?.data ?? []) as Norm[]

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Transparencia', href: '/transparencia' },
          { label: 'Normatividad' },
        ]}
      />
      <PageHeader title="Normatividad" description="Normas publicadas por la entidad." />
      <form
        method="get"
        className="grid gap-3 rounded-md border border-border bg-surface p-4 md:grid-cols-4"
      >
        <label className="flex flex-col gap-1 font-body text-body font-semibold">
          Texto
          <input
            name="q"
            defaultValue={value(params, 'q')}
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
            <option value="ley">Ley</option>
            <option value="decreto">Decreto</option>
            <option value="resolucion">Resolución</option>
            <option value="acuerdo">Acuerdo</option>
            <option value="circular">Circular</option>
            <option value="ordenanza">Ordenanza</option>
            <option value="otro">Otro</option>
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
        <button
          type="submit"
          className="min-h-11 self-end rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse"
        >
          Filtrar
        </button>
      </form>
      {norms.length === 0 ? (
        <EmptyState
          title="No se encontraron normas"
          description="Ajusta los filtros o consulta más tarde."
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {norms.map((norm) => (
            <li key={norm.id} className="rounded-md border border-border bg-background p-4">
              <p className="font-body text-body text-muted">
                {labelFor(NORM_TYPE_LABELS, norm.type)} {norm.number} de {norm.year} ·{' '}
                {labelFor(NORM_VALIDITY_LABELS, norm.validityStatus)}
              </p>
              <h2 className="font-heading text-h3 font-bold text-foreground">
                <Link href={norm.url} className="hover:underline focus-visible:focus-ring">
                  {norm.epigraph}
                </Link>
              </h2>
              <p className="font-body text-body text-muted">
                Publicada el{' '}
                <time dateTime={norm.publicationDate}>{formatDate(norm.publicationDate)}</time>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
