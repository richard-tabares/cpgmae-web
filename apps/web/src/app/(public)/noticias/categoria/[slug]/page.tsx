import type { Metadata } from 'next'
import type { News } from '@cpgmae/contracts/content'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { ContentCard, ContentGrid } from '@/components/content/content-card'
import { MediaImage } from '@/components/content/media-image'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getNewsList } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return buildMetadata({ title: `Noticias: ${slug}`, path: `/noticias/categoria/${slug}` })
}

export default async function NewsCategoryPage({ params }: Props) {
  const { slug } = await params
  const result = await getNewsList({ category: slug, pageSize: 24 }).catch(() => null)
  const news = (result?.data ?? []) as News[]

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Noticias', href: '/noticias' }, { label: slug }]} />
      <PageHeader title={`Noticias: ${slug}`} />
      {news.length === 0 ? <EmptyState title="No hay noticias en esta categoría" /> : (
        <ContentGrid>
          {news.map((item) => (
            <ContentCard key={item.id} title={item.title} href={`/noticias/${item.slug}`} summary={item.excerpt} image={<MediaImage mediaId={item.coverMediaId} alt={item.title} />} meta={<span className="font-body text-body text-muted">{formatDate(item.publishedAt)}</span>} />
          ))}
        </ContentGrid>
      )}
    </div>
  )
}
