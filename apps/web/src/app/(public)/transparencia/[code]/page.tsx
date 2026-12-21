import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { RichText } from '@/components/content/rich-text'
import { EmptyState } from '@/components/ui/empty-state'
import { TransparencySearch } from '@/features/transparency/transparency-search'
import { TransparencySubsectionLink } from '@/features/transparency/transparency-subsection-link'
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
          actions={<TransparencySearch variant="action" />}
        />
        {section.notApplicable ? (
          <section className="rounded-md border border-border bg-surface p-6">
            <h2 className="font-heading text-h3 font-bold text-foreground">No aplica</h2>
            <p className="font-body text-body text-muted">{section.justification}</p>
          </section>
        ) : section.subsections.length === 0 ? (
          <EmptyState
            title="Esta sección aún no tiene subsecciones publicadas"
            description="Consulta la búsqueda institucional o comunícate con la entidad."
            action={<TransparencySearch variant="action" />}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {section.subsections.map((subsection) => {
              const item =
                section.items.find((candidate) => candidate.subsectionId === subsection.id) ??
                null
              return (
                <li key={subsection.id}>
                  <TransparencySubsectionLink
                    name={subsection.name}
                    description={subsection.description}
                    item={item}
                  />
                </li>
              )
            })}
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
      <article className="flex flex-col gap-4">
        <h1 className="font-heading text-h1 font-black text-foreground">{page.title}</h1>
        <p className="font-body text-body text-muted">
          Publicado el <time dateTime={page.publishedAt}>{formatDate(page.publishedAt)}</time>
        </p>
        <RichText html={page.bodyHtml} className="max-w-none" />
      </article>
    </div>
  )
}
