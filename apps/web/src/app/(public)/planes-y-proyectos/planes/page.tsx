import type { Metadata } from 'next'
import Link from 'next/link'
import type { Plan } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getPlans } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Planes de acción', path: '/planes-y-proyectos/planes' })

export default async function PlansPage() {
  const result = await getPlans({ pageSize: 50 }).catch(() => null)
  const plans = (result?.data ?? []) as Plan[]

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Planes y Proyectos', href: '/planes-y-proyectos' }, { label: 'Planes de acción' }]} />
      <PageHeader title="Planes de acción" />
      {plans.length === 0 ? (
        <EmptyState title="No hay planes publicados" />
      ) : (
        <ul className="flex flex-col gap-3">
          {plans.map((plan) => (
            <li key={plan.id} className="rounded-md border border-border bg-background p-4">
              <p className="font-body text-body text-muted">{plan.type} · {plan.period}</p>
              <h2 className="font-heading text-h3 font-bold text-foreground">
                <Link href={plan.url} className="hover:underline focus-visible:focus-ring">{plan.name}</Link>
              </h2>
              <p className="font-body text-body text-muted">Vigencia: {formatDate(plan.validityStart)} a {formatDate(plan.validityEnd)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
