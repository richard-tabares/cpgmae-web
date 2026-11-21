import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { getDocument, getDocumentVersions } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { mediaUrl } from '@/lib/media'
import { buildMetadata } from '@/lib/seo/metadata'
import { orNotFound } from '@/lib/api/errors'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const document = await orNotFound(getDocument(slug))
  if (document === null)
    return buildMetadata({ title: 'Documento no encontrado', path: `/documentos/${slug}` })
  return buildMetadata({
    title: document.title,
    description: document.description,
    path: `/documentos/${document.slug}`,
  })
}

export default async function DocumentDetailPage({ params }: Props) {
  const { slug } = await params
  const document = await orNotFound(getDocument(slug))
  if (document === null) notFound()
  const versions = await getDocumentVersions(slug).catch(() => [])

  return (
    <div className="flex max-w-measure flex-col gap-6">
      <Breadcrumbs
        items={[{ label: 'Inicio', href: '/' }, { label: 'Documentos' }, { label: document.title }]}
      />
      <PageHeader title={document.title} description={document.description} />
      <dl className="grid gap-2 rounded-md border border-border bg-surface p-4 sm:grid-cols-2">
        <div>
          <dt className="font-semibold">Tipo</dt>
          <dd className="text-muted">{document.documentType}</dd>
        </div>
        <div>
          <dt className="font-semibold">Publicación</dt>
          <dd className="text-muted">{formatDate(document.publicationDate)}</dd>
        </div>
        <div>
          <dt className="font-semibold">Fuente</dt>
          <dd className="text-muted">{document.source ?? 'No registra'}</dd>
        </div>
        <div>
          <dt className="font-semibold">Autor</dt>
          <dd className="text-muted">{document.author ?? 'No registra'}</dd>
        </div>
        <div>
          <dt className="font-semibold">Versión actual</dt>
          <dd className="text-muted">{document.currentVersion}</dd>
        </div>
        <div>
          <dt className="font-semibold">Accesibilidad</dt>
          <dd className="text-muted">
            {document.accessibilityChecked ? 'Verificada' : 'Pendiente'}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-3">
        <a
          href={`/api/v1/documents/${document.slug}/download`}
          className="inline-flex min-h-11 items-center rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse"
        >
          Descargar documento
        </a>
        <a
          href={mediaUrl(document.mediaId)}
          className="inline-flex min-h-11 items-center rounded-md border border-border-control px-4 py-2 font-body text-body font-semibold text-foreground hover:bg-surface focus-visible:focus-ring"
        >
          Abrir archivo
        </a>
      </div>
      <p className="font-body text-body text-muted">Checksum: {document.checksumSha256}</p>
      {document.transparencySectionCodes.length === 0 ? null : (
        <p className="font-body text-body text-muted">
          Secciones de Transparencia: {document.transparencySectionCodes.join(', ')}
        </p>
      )}
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-h2 font-bold text-foreground">Versiones</h2>
        <ul className="flex flex-col gap-2">
          {versions.map((version) => (
            <li key={version.id}>
              <a
                href={`/api/v1/documents/${document.slug}/versions/${version.version}/download`}
                className="font-body text-body font-semibold text-link hover:underline"
              >
                Versión {version.version}
              </a>
              <span className="font-body text-body text-muted">
                {' '}
                · {formatDate(version.publishedAt)} · {version.mediaOriginalName ?? 'Archivo'}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <Link href="/buscar" className="font-body text-body font-semibold text-link hover:underline">
        Buscar más documentos
      </Link>
    </div>
  )
}
