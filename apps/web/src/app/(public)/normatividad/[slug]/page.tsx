import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { Alert } from '@/components/ui/alert'
import { getNorm, getNormComments } from '@/lib/api/content'
import { NORM_TYPE_LABELS, NORM_VALIDITY_LABELS, labelFor } from '@/lib/content-labels'
import { formatDate } from '@/lib/dates'
import { NormCommentForm } from '@/features/norms/comment-form'
import { buildMetadata } from '@/lib/seo/metadata'
import { mediaUrl } from '@/lib/media'
import { orNotFound } from '@/lib/api/errors'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const norm = await orNotFound(getNorm(slug))
  if (norm === null)
    return buildMetadata({ title: 'Norma no encontrada', path: `/normatividad/${slug}` })
  return buildMetadata({ title: norm.epigraph, description: norm.summary, path: norm.url })
}

export default async function NormDetailPage({ params }: Props) {
  const { slug } = await params
  const norm = await orNotFound(getNorm(slug))
  if (norm === null) notFound()
  const comments = await getNormComments(slug).catch(() => null)
  const project = comments?.project ?? null
  const projectOpen =
    project !== null &&
    (project.commentPeriodStart === null ||
      project.commentPeriodStart <= new Date().toISOString().slice(0, 10)) &&
    (project.commentPeriodEnd === null ||
      project.commentPeriodEnd >= new Date().toISOString().slice(0, 10))

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Transparencia', href: '/transparencia' },
          { label: 'Normatividad', href: '/normatividad' },
          { label: norm.epigraph },
        ]}
      />
      <PageHeader
        title={norm.epigraph}
        description={`${labelFor(NORM_TYPE_LABELS, norm.type)} ${norm.number} de ${norm.year} · ${norm.issuingEntity}`}
      />
      <dl className="grid gap-2 rounded-md border border-border bg-surface p-4 sm:grid-cols-2">
        <div>
          <dt className="font-body text-body font-semibold">Estado de vigencia</dt>
          <dd className="font-body text-body text-muted">
            {labelFor(NORM_VALIDITY_LABELS, norm.validityStatus)}
          </dd>
        </div>
        <div>
          <dt className="font-body text-body font-semibold">Fecha de publicación</dt>
          <dd className="font-body text-body text-muted">
            <time dateTime={norm.publicationDate}>{formatDate(norm.publicationDate)}</time>
          </dd>
        </div>
      </dl>
      {norm.summary === null ? null : (
        <p className="font-body text-body text-foreground">{norm.summary}</p>
      )}
      <div className="flex flex-wrap gap-3">
        {norm.officialUrl === null ? null : (
          <a
            href={norm.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-body text-body font-semibold text-link hover:underline"
          >
            Consultar enlace oficial
          </a>
        )}
        {norm.mediaId === null ? null : (
          <a
            href={mediaUrl(norm.mediaId)}
            className="font-body text-body font-semibold text-link hover:underline"
          >
            Descargar archivo
          </a>
        )}
      </div>
      {project === null ? null : (
        <section className="flex flex-col gap-4 rounded-md border border-border p-4">
          <h2 className="font-heading text-h2 font-bold text-foreground">
            Proyecto normativo para comentarios
          </h2>
          <p className="font-body text-body text-foreground">{project.body}</p>
          <p className="font-body text-body text-muted">
            Periodo: {formatDate(project.commentPeriodStart)} a{' '}
            {formatDate(project.commentPeriodEnd)}
          </p>
          {projectOpen ? (
            <NormCommentForm parentId={project.id} />
          ) : (
            <Alert variant="info" title="El periodo de comentarios está cerrado" />
          )}
          <div>
            <h3 className="font-heading text-h3 font-bold text-foreground">
              Comentarios publicados
            </h3>
            {comments?.comments.length === 0 ? (
              <p className="font-body text-body text-muted">Aún no hay comentarios aprobados.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {comments?.comments.map((comment) => (
                  <li key={comment.id} className="rounded-md border border-border bg-surface p-3">
                    <p className="font-body text-body font-semibold">
                      {comment.authorName ?? 'Ciudadanía'}
                    </p>
                    <p className="font-body text-body">{comment.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
      <Link
        href="/normatividad"
        className="font-body text-body font-semibold text-link hover:underline"
      >
        Volver a normatividad
      </Link>
    </div>
  )
}
