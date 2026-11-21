import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { ContentCard, ContentGrid } from '@/components/content/content-card'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getDocuments } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Publicaciones',
  path: '/galeria/publicaciones',
})

const groups = [
  { type: 'cartilla', title: 'Cartillas' },
  { type: 'presentacion', title: 'Presentaciones' },
  { type: 'plegable', title: 'Plegables' },
]

export default async function PublicationsPage() {
  const results = await Promise.all(
    groups.map((group) => getDocuments({ documentType: group.type, pageSize: 6 })),
  )
  const groupsWithItems = groups.map((group, index) => ({
    ...group,
    items: results[index]?.data ?? [],
  }))

  return (
    <div className="flex flex-col gap-8">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Institucional', href: '/institucional' },
          { label: 'Galería', href: '/galeria' },
          { label: 'Publicaciones' },
        ]}
      />
      <PageHeader
        title="Publicaciones"
        description="Documentos institucionales para consulta y descarga."
      />
      {groupsWithItems.map((group) => (
        <section
          key={group.type}
          aria-labelledby={`publicaciones-${group.type}`}
          className="flex flex-col gap-4"
        >
          <h2
            id={`publicaciones-${group.type}`}
            className="font-heading text-h2 font-bold text-foreground"
          >
            {group.title}
          </h2>
          {group.items.length === 0 ? (
            <EmptyState title={`Aún no hay ${group.title.toLowerCase()}`} headingLevel={3} />
          ) : (
            <ContentGrid>
              {group.items.map((document) => (
                <ContentCard
                  key={document.id}
                  title={document.title}
                  href={`/documentos/${document.slug}`}
                  summary={document.description}
                  meta={
                    <span className="font-body text-body text-muted">
                      {formatDate(document.publicationDate)}
                    </span>
                  }
                />
              ))}
            </ContentGrid>
          )}
        </section>
      ))}
    </div>
  )
}
