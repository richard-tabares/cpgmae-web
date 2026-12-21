import type { Metadata } from 'next'
import Link from 'next/link'
import type { Plan } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { YearGroupSection } from '@/components/content/year-group'
import { EmptyState } from '@/components/ui/empty-state'
import { getAllPlans } from '@/lib/api/content'
import { PLAN_TYPE_LABELS, labelFor } from '@/lib/content-labels'
import { formatDate } from '@/lib/dates'
import { groupByYear } from '@/lib/grouping'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Planes de acción',
  path: '/planes-y-proyectos/planes',
})

export default async function PlansPage() {
  const plans = (await getAllPlans().catch(() => [])) as Plan[]
  const groups = groupByYear(plans, (plan) => plan.year)

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Planes y Proyectos', href: '/planes-y-proyectos' },
          { label: 'Planes de acción' },
        ]}
      />
      <PageHeader title="Planes de acción" />
      {plans.length === 0 ? (
        <EmptyState title="No hay planes publicados" />
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map((group) => (
            <YearGroupSection key={group.year} year={group.year}>
              <ul className="flex flex-col gap-3">
                {group.items.map((plan) => (
                  <li key={plan.id} className="rounded-md border border-border bg-background p-4">
                    <p className="font-body text-body text-muted">
                      {labelFor(PLAN_TYPE_LABELS, plan.type)} · {plan.period}
                    </p>
                    <h3 className="font-heading text-h3 font-bold text-foreground">
                      <Link href={plan.url} className="hover:underline focus-visible:focus-ring">
                        {plan.name}
                      </Link>
                    </h3>
                    <p className="font-body text-body text-muted">
                      Vigencia: {formatDate(plan.validityStart)} a {formatDate(plan.validityEnd)}
                    </p>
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
