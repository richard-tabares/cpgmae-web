import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { MediaImage } from '@/components/content/media-image'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getGallery } from '@/lib/api/content'
import { buildMetadata } from '@/lib/seo/metadata'
import { orNotFound } from '@/lib/api/errors'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const gallery = await orNotFound(getGallery(slug))
  if (gallery === null)
    return buildMetadata({ title: 'Galería no encontrada', path: `/galeria/${slug}` })
  return buildMetadata({
    title: gallery.title,
    description: gallery.description,
    path: `/galeria/${gallery.slug}`,
    image: gallery.coverMediaId === null ? undefined : `/api/v1/media/${gallery.coverMediaId}`,
  })
}

export default async function GalleryDetailPage({ params }: Props) {
  const { slug } = await params
  const gallery = await orNotFound(getGallery(slug))
  if (gallery === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Institucional', href: '/institucional' },
          { label: 'Galería', href: '/galeria' },
          { label: 'Fotografías', href: '/galeria/fotografias' },
          { label: gallery.title },
        ]}
      />
      <PageHeader title={gallery.title} description={gallery.description} />
      {gallery.items.length === 0 ? (
        <EmptyState title="Este álbum aún no tiene fotografías" />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {gallery.items.map((item) => (
            <figure key={item.id} className="flex flex-col gap-2">
              <div className="aspect-[4/3] overflow-hidden rounded-md border border-border bg-surface">
                <MediaImage mediaId={item.mediaId} alt={item.altText} size={768} />
              </div>
              {item.caption === null ? null : (
                <figcaption className="font-body text-body text-muted">
                  {item.caption}
                  {item.credit === null ? null : ` — ${item.credit}`}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      )}
    </div>
  )
}
