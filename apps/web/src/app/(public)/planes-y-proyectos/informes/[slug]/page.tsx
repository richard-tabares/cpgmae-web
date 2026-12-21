import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { getReport } from '@/lib/api/content'
import { REPORT_TYPE_LABELS, labelFor } from '@/lib/content-labels'
import { formatDate } from '@/lib/dates'
import { mediaUrl } from '@/lib/media'
import { buildMetadata } from '@/lib/seo/metadata'
import { orNotFound } from '@/lib/api/errors'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const report = await orNotFound(getReport(slug))
  if (report === null)
    return buildMetadata({
      title: 'Informe no encontrado',
      path: `/planes-y-proyectos/informes/${slug}`,
    })
  return buildMetadata({ title: report.title, path: report.url })
}

export default async function ReportDetailPage({ params }: Props) {
  const { slug } = await params
  const report = await orNotFound(getReport(slug))
  if (report === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Planes y Proyectos', href: '/planes-y-proyectos' },
          { label: 'Informes', href: '/planes-y-proyectos/informes' },
          { label: report.title },
        ]}
      />
      <PageHeader
        title={report.title}
        description={
          report.period === null
            ? `${labelFor(REPORT_TYPE_LABELS, report.type)} · ${report.year}`
            : `${labelFor(REPORT_TYPE_LABELS, report.type)} · ${report.period} · ${report.year}`
        }
      />
      <p className="font-body text-body text-muted">
        Publicado el {formatDate(report.publicationDate)}
      </p>
      {report.mediaId === null ? null : (
        <a
          href={mediaUrl(report.mediaId)}
          className="font-body text-body font-semibold text-link hover:underline"
        >
          Descargar informe
        </a>
      )}
      <Link
        href="/planes-y-proyectos/informes"
        className="font-body text-body font-semibold text-link hover:underline"
      >
        Volver
      </Link>
    </div>
  )
}
