import type { Metadata } from 'next'
import Link from 'next/link'
import type { Contract } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getContracts } from '@/lib/api/content'
import { CONTRACT_STATUS_LABELS, CONTRACT_TYPE_LABELS, labelFor } from '@/lib/content-labels'
import { formatDate } from '@/lib/dates'
import { formatCurrency } from '@/lib/format'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Contratación', path: '/contratacion' })

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function value(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const raw = params[key]
  return typeof raw === 'string' && raw.length > 0 ? raw : undefined
}

export default async function ContractsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const query = {
    ...(value(params, 'q') === undefined ? {} : { q: value(params, 'q') }),
    ...(value(params, 'contractType') === undefined
      ? {}
      : { contractType: value(params, 'contractType') }),
    ...(value(params, 'status') === undefined ? {} : { status: value(params, 'status') }),
    page: value(params, 'page') ?? '1',
    pageSize: 20,
  }
  const result = await getContracts(query).catch(() => null)
  const contracts = (result?.data ?? []) as Contract[]

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Transparencia', href: '/transparencia' },
          { label: 'Contratación' },
        ]}
      />
      <PageHeader
        title="Contratación"
        description="Contratos y convenios celebrados por la entidad."
      />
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
            name="contractType"
            defaultValue={value(params, 'contractType')}
            className="min-h-11 rounded-md border border-border-control bg-background px-3 py-2 font-normal"
          >
            <option value="">Todos</option>
            <option value="contrato">Contrato</option>
            <option value="convenio">Convenio</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 font-body text-body font-semibold">
          Estado
          <select
            name="status"
            defaultValue={value(params, 'status')}
            className="min-h-11 rounded-md border border-border-control bg-background px-3 py-2 font-normal"
          >
            <option value="">Todos</option>
            <option value="celebrado">Celebrado</option>
            <option value="en_ejecucion">En ejecución</option>
            <option value="terminado">Terminado</option>
            <option value="liquidado">Liquidado</option>
            <option value="otro">Otro</option>
          </select>
        </label>
        <button
          type="submit"
          className="min-h-11 self-end rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse"
        >
          Filtrar
        </button>
      </form>
      {contracts.length === 0 ? (
        <EmptyState
          title="No se encontraron contratos"
          description="Ajusta los filtros o consulta más tarde."
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {contracts.map((contract) => (
            <li key={contract.id} className="rounded-md border border-border bg-background p-4">
              <p className="font-body text-body text-muted">
                {labelFor(CONTRACT_TYPE_LABELS, contract.contractType)} {contract.number} ·{' '}
                {labelFor(CONTRACT_STATUS_LABELS, contract.status)}
              </p>
              <h2 className="font-heading text-h3 font-bold text-foreground">
                <Link href={contract.url} className="hover:underline focus-visible:focus-ring">
                  {contract.object}
                </Link>
              </h2>
              <p className="font-body text-body text-muted">
                {contract.contractor} · {formatCurrency(contract.value)} ·{' '}
                {formatDate(contract.startDate)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
