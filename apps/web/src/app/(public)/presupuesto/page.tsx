import type { Metadata } from 'next'
import Link from 'next/link'
import type { Budget } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getBudgets } from '@/lib/api/content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Presupuesto', path: '/presupuesto' })

export default async function BudgetsPage() {
  const result = await getBudgets({ pageSize: 50 }).catch(() => null)
  const budgets = (result?.data ?? []) as Budget[]

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Planes y Proyectos', href: '/planes-y-proyectos' }, { label: 'Presupuesto' }]} />
      <PageHeader title="Presupuesto" description="Presupuesto general y ejecución por vigencia." />
      {budgets.length === 0 ? (
        <EmptyState title="No hay presupuestos publicados" />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {budgets.map((budget) => (
            <li key={budget.id}>
              <Link href={budget.url} className="block rounded-md border border-border bg-background p-4 font-body text-body font-semibold text-foreground hover:border-action focus-visible:focus-ring">
                Presupuesto {budget.year}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
