import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { RichText } from '@/components/content/rich-text'
import { getDataset, getPage } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { formatFileSize } from '@/lib/format'
import { mediaUrl } from '@/lib/media'
import { buildMetadata } from '@/lib/seo/metadata'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const dataset = await getDataset(slug).catch(() => null)
  if (dataset !== null) return buildMetadata({ title: dataset.name, description: dataset.description, path: dataset.url })
  const page = await getPage(slug).catch(() => null)
  if (page !== null && page.url === `/datos-abiertos/${slug}`) return buildMetadata({ title: page.title, path: page.url })
  return buildMetadata({ title: 'Contenido no encontrado', path: `/datos-abiertos/${slug}` })
}

export default async function DatasetDetailPage({ params }: Props) {
  const { slug } = await params
  const dataset = await getDataset(slug).catch(() => null)

  if (dataset === null) {
    const page = await getPage(slug).catch(() => null)
    if (page === null || page.url !== `/datos-abiertos/${slug}`) notFound()
    return (
      <div className="flex flex-col gap-6">
        <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Datos abiertos', href: '/datos-abiertos' }, { label: page.title }]} />
        <h1 className="font-heading text-h1 font-black text-foreground">{page.title}</h1>
        <RichText html={page.bodyHtml} className="max-w-none" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Datos abiertos', href: '/datos-abiertos' }, { label: dataset.name }]} />
      <PageHeader
        title={dataset.name}
        description={dataset.description}
        actions={dataset.datosGovUrl === null ? undefined : (
          <a href={dataset.datosGovUrl} target="_blank" rel="noopener noreferrer" className="font-body text-body font-semibold text-link hover:underline">
            Ver en datos.gov.co
          </a>
        )}
      />
      <dl className="grid gap-2 rounded-md border border-border bg-surface p-4 sm:grid-cols-2">
        <div><dt className="font-semibold">Formatos</dt><dd className="text-muted">{dataset.formats.join(', ')}</dd></div>
        <div><dt className="font-semibold">Licencia</dt><dd className="text-muted">{dataset.license}</dd></div>
        <div><dt className="font-semibold">Publicación</dt><dd className="text-muted">{formatDate(dataset.publicationDate)}</dd></div>
      </dl>
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-h2 font-bold text-foreground">Recursos</h2>
        {dataset.resources.length === 0 ? (
          <p className="font-body text-body text-muted">No hay recursos publicados.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {dataset.resources.map((resource) => (
              <li key={resource.id}>
                {resource.mediaId === null ? (
                  resource.url === null ? <span>{resource.name}</span> : (
                    <a href={resource.url} target="_blank" rel="noopener noreferrer" className="font-body text-body font-semibold text-link hover:underline">{resource.name}</a>
                  )
                ) : (
                  <a href={mediaUrl(resource.mediaId)} className="font-body text-body font-semibold text-link hover:underline">{resource.name}</a>
                )}
                <span className="font-body text-body text-muted"> · {resource.format} · {formatFileSize(resource.mediaSizeBytes)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
