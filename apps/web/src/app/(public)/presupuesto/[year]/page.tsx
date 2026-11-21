import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getBudget } from '@/lib/api/content'
import { orNotFound } from '@/lib/api/errors'
import { formatCurrency } from '@/lib/format'
import { buildMetadata } from '@/lib/seo/metadata'

type Props = { params: Promise<{ year: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year } = await params
  return buildMetadata({ title: `Presupuesto ${year}`, path: `/presupuesto/${year}` })
}

export default async function BudgetDetailPage({ params }: Props) {
  const { year } = await params
  const parsed = Number(year)
  if (!Number.isInteger(parsed) || parsed < 1900 || parsed > 2100) notFound()
  const budget = await orNotFound(getBudget(parsed))
  if (budget === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Planes y Proyectos', href: '/planes-y-proyectos' },
          { label: 'Presupuesto', href: '/presupuesto' },
          { label: String(budget.year) },
        ]}
      />
      <PageHeader
        title={`Presupuesto ${budget.year}`}
        description={`Aprobado: ${formatCurrency(budget.approvedTotal)} · Ejecutado: ${formatCurrency(budget.executedTotal)}`}
      />
      {budget.notes === null ? null : (
        <p className="font-body text-body text-muted">{budget.notes}</p>
      )}
      {budget.items.length === 0 ? (
        <EmptyState title="No hay ítems de presupuesto publicados" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse font-body text-body">
            <caption className="pb-2 text-left font-semibold">
              Ítems del presupuesto {budget.year}
            </caption>
            <thead>
              <tr>
                <th scope="col" className="border border-border bg-surface p-2 text-left">
                  Código
                </th>
                <th scope="col" className="border border-border bg-surface p-2 text-left">
                  Nombre
                </th>
                <th scope="col" className="border border-border bg-surface p-2 text-left">
                  Categoría
                </th>
                <th scope="col" className="border border-border bg-surface p-2 text-right">
                  Asignado
                </th>
                <th scope="col" className="border border-border bg-surface p-2 text-right">
                  Ejecutado
                </th>
              </tr>
            </thead>
            <tbody>
              {budget.items.map((item) => (
                <tr key={item.id}>
                  <td className="border border-border p-2">{item.code}</td>
                  <td className="border border-border p-2">{item.name}</td>
                  <td className="border border-border p-2">{item.category}</td>
                  <td className="border border-border p-2 text-right">
                    {formatCurrency(item.assignedAmount)}
                  </td>
                  <td className="border border-border p-2 text-right">
                    {formatCurrency(item.executedAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
