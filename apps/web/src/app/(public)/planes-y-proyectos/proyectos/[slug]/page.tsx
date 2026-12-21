import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { RichText } from '@/components/content/rich-text'
import { getProject } from '@/lib/api/content'
import { PROJECT_STATUS_LABELS, labelFor } from '@/lib/content-labels'
import { formatDate } from '@/lib/dates'
import { formatCurrency } from '@/lib/format'
import { mediaUrl } from '@/lib/media'
import { buildMetadata } from '@/lib/seo/metadata'
import { orNotFound } from '@/lib/api/errors'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const project = await orNotFound(getProject(slug))
  if (project === null)
    return buildMetadata({
      title: 'Proyecto no encontrado',
      path: `/planes-y-proyectos/proyectos/${slug}`,
    })
  return buildMetadata({
    title: project.name,
    description: project.descriptionText,
    path: project.url,
  })
}

export default async function ProjectDetailPage({ params }: Props) {
  const { slug } = await params
  const project = await orNotFound(getProject(slug))
  if (project === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Planes y Proyectos', href: '/planes-y-proyectos' },
          { label: 'Proyectos', href: '/planes-y-proyectos/proyectos' },
          { label: project.name },
        ]}
      />
      <PageHeader
        title={project.name}
        description={`${labelFor(PROJECT_STATUS_LABELS, project.status)} · ${project.year} · ${formatCurrency(project.budget)}`}
      />
      <p className="font-body text-body text-muted">
        {formatDate(project.startDate)} a {formatDate(project.endDate)}
      </p>
      {project.descriptionHtml === null ? null : (
        <RichText html={project.descriptionHtml} className="max-w-none" />
      )}
      {project.mediaId === null ? null : (
        <a
          href={mediaUrl(project.mediaId)}
          className="font-body text-body font-semibold text-link hover:underline"
        >
          Ver archivo del proyecto
        </a>
      )}
      <Link
        href="/planes-y-proyectos/proyectos"
        className="font-body text-body font-semibold text-link hover:underline"
      >
        Volver
      </Link>
    </div>
  )
}
