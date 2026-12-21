import type { Metadata } from 'next'
import Link from 'next/link'
import type { Budget } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { YearGroupSection } from '@/components/content/year-group'
import { EmptyState } from '@/components/ui/empty-state'
import { getAllBudgets } from '@/lib/api/content'
import { groupByYear } from '@/lib/grouping'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Presupuesto', path: '/presupuesto' })

export default async function BudgetsPage() {
  const budgets = (await getAllBudgets().catch(() => [])) as Budget[]
  const groups = groupByYear(budgets, (budget) => budget.year)

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Planes y Proyectos', href: '/planes-y-proyectos' },
          { label: 'Presupuesto' },
        ]}
      />
      <PageHeader title="Presupuesto" description="Presupuesto general y ejecución por vigencia." />
      {budgets.length === 0 ? (
        <EmptyState title="No hay presupuestos publicados" />
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map((group) => (
            <YearGroupSection key={group.year} year={group.year}>
              <ul className="grid gap-3 sm:grid-cols-2">
                {group.items.map((budget) => (
                  <li key={budget.id}>
                    <h3 className="font-heading text-h3 font-bold text-foreground">
                      <Link
                        href={budget.url}
                        className="block rounded-md border border-border bg-background p-4 font-body text-body font-semibold text-foreground hover:border-action focus-visible:focus-ring"
                      >
                        Presupuesto {budget.year}
                      </Link>
                    </h3>
                  </li>
                ))}
              </ul>
            </YearGroupSection>
          ))}
        </div>
      )}
    </div>
  )
}
