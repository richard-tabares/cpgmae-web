import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { getPlan } from '@/lib/api/content'
import { PLAN_TYPE_LABELS, labelFor } from '@/lib/content-labels'
import { formatDate } from '@/lib/dates'
import { mediaUrl } from '@/lib/media'
import { buildMetadata } from '@/lib/seo/metadata'
import { orNotFound } from '@/lib/api/errors'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const plan = await orNotFound(getPlan(slug))
  if (plan === null)
    return buildMetadata({
      title: 'Plan no encontrado',
      path: `/planes-y-proyectos/planes/${slug}`,
    })
  return buildMetadata({ title: plan.name, path: plan.url })
}

export default async function PlanDetailPage({ params }: Props) {
  const { slug } = await params
  const plan = await orNotFound(getPlan(slug))
  if (plan === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Planes y Proyectos', href: '/planes-y-proyectos' },
          { label: 'Planes', href: '/planes-y-proyectos/planes' },
          { label: plan.name },
        ]}
      />
      <PageHeader
        title={plan.name}
        description={`${labelFor(PLAN_TYPE_LABELS, plan.type)} · ${plan.period} · ${plan.year}`}
      />
      <p className="font-body text-body text-muted">
        Vigencia: {formatDate(plan.validityStart)} a {formatDate(plan.validityEnd)}
      </p>
      {plan.mediaId === null ? null : (
        <a
          href={mediaUrl(plan.mediaId)}
          className="font-body text-body font-semibold text-link hover:underline"
        >
          Descargar plan
        </a>
      )}
      <Link
        href="/planes-y-proyectos/planes"
        className="font-body text-body font-semibold text-link hover:underline"
      >
        Volver
      </Link>
    </div>
  )
}
