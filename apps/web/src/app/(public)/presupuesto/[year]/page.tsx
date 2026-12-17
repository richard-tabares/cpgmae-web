import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { getBudget } from '@/lib/api/content'
import { mediaUrl } from '@/lib/media'
import { orNotFound } from '@/lib/api/errors'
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
      <PageHeader title={`Presupuesto ${budget.year}`} />
      {budget.notes === null ? null : (
        <p className="font-body text-body text-muted">{budget.notes}</p>
      )}
      {budget.mediaId === null ? null : (
        <a
          href={mediaUrl(budget.mediaId)}
          className="font-body text-body font-semibold text-link hover:underline"
        >
          Descargar presupuesto
        </a>
      )}
    </div>
  )
}
