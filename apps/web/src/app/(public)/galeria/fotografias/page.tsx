import type { Metadata } from 'next'
import type { Gallery } from '@cpgmae/contracts/content'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { ContentCard, ContentGrid } from '@/components/content/content-card'
import { MediaImage } from '@/components/content/media-image'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getGalleries } from '@/lib/api/content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Fotografías',
  path: '/galeria/fotografias',
})

export default async function PhotoGalleriesPage() {
  const galleries = await getGalleries({ pageSize: 24 }).catch(() => null)
  const items = (galleries?.data ?? []) as Gallery[]

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Institucional', href: '/institucional' },
          { label: 'Galería', href: '/galeria' },
          { label: 'Fotografías' },
        ]}
      />
      <PageHeader title="Fotografías" description="Álbumes de actividades institucionales." />
      {items.length === 0 ? (
        <EmptyState title="Aún no hay álbumes publicados" />
      ) : (
        <ContentGrid>
          {items.map((gallery) => (
            <ContentCard
              key={gallery.id}
              title={gallery.title}
              href={`/galeria/${gallery.slug}`}
              summary={gallery.description}
              image={<MediaImage mediaId={gallery.coverMediaId} alt={gallery.title} />}
            />
          ))}
        </ContentGrid>
      )}
    </div>
  )
}
