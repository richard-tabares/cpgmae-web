import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { RichText } from '@/components/content/rich-text'
import { EmptyState } from '@/components/ui/empty-state'
import { getPage, getTransparencySection } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'

type Props = { params: Promise<{ code: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params
  const section = await getTransparencySection(code).catch(() => null)
  if (section !== null) {
    return buildMetadata({
      title: section.name,
      description: section.description,
      path: `/transparencia/${section.code}`,
    })
  }
  const page = await getPage(code).catch(() => null)
  if (page !== null && page.url === `/transparencia/${code}`) {
    return buildMetadata({
      title: page.metaTitle ?? page.title,
      description: page.metaDescription ?? page.excerpt,
      path: page.url,
    })
  }
  return buildMetadata({ title: 'Sección no encontrada', path: `/transparencia/${code}` })
}

export default async function TransparencySectionPage({ params }: Props) {
  const { code } = await params
  const section = await getTransparencySection(code).catch(() => null)

  if (section !== null) {
    const items = [...section.items].sort((left, right) =>
      (right.contentPublishedAt ?? right.createdAt).localeCompare(
        left.contentPublishedAt ?? left.createdAt,
      ),
    )

    return (
      <div className="flex flex-col gap-6">
        <Breadcrumbs
          items={[
            { label: 'Inicio', href: '/' },
            { label: 'Transparencia', href: '/transparencia' },
            { label: section.name },
          ]}
        />
        <PageHeader
          title={section.name}
          description={section.description ?? undefined}
          actions={
            <Link
              href={`/buscar?section=${section.code}`}
              className="inline-flex min-h-11 items-center rounded-md border border-border-control px-4 py-2 font-body text-body font-semibold text-foreground hover:bg-surface focus-visible:focus-ring"
            >
              Buscar en esta sección
            </Link>
          }
        />
        {section.notApplicable ? (
          <section className="rounded-md border border-border bg-surface p-6">
            <h2 className="font-heading text-h3 font-bold text-foreground">No aplica</h2>
            <p className="font-body text-body text-muted">{section.justification}</p>
          </section>
        ) : items.length === 0 ? (
          <EmptyState
            title="Esta sección aún no tiene ítems publicados"
            description="Consulta la búsqueda institucional o comunícate con la entidad."
            action={
              <Link href={`/buscar?section=${section.code}`} className="font-body text-body font-semibold text-link hover:underline">
                Buscar en esta sección
              </Link>
            }
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {items.map((item) => (
              <li key={item.id} className="rounded-md border border-border bg-background p-4">
                <p className="font-body text-body text-muted">
                  {item.contentType} ·{" "}
                  {item.contentPublishedAt === null ? 'Sin fecha' : formatDate(item.contentPublishedAt)}
                </p>
                <h2 className="font-heading text-h3 font-bold text-foreground">
                  <Link href={item.contentUrl} className="hover:underline focus-visible:focus-ring">
                    {item.contentTitle}
                  </Link>
                </h2>
                {item.contentSummary === null ? null : (
                  <p className="font-body text-body text-muted">{item.contentSummary}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  const page = await getPage(code).catch(() => null)
  if (page === null || page.url !== `/transparencia/${code}`) notFound()

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Transparencia', href: '/transparencia' },
          { label: page.title },
        ]}
      />
      <article className="flex max-w-measure flex-col gap-4">
        <h1 className="font-heading text-h1 font-black text-foreground">{page.title}</h1>
        <p className="font-body text-body text-muted">
          Publicado el <time dateTime={page.publishedAt}>{formatDate(page.publishedAt)}</time>
        </p>
        <RichText html={page.bodyHtml} className="max-w-none" />
      </article>
    </div>
  )
}
