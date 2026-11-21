import type { Metadata } from 'next'
import Link from 'next/link'
import type { News } from '@cpgmae/contracts/content'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { ContentCard, ContentGrid } from '@/components/content/content-card'
import { MediaImage } from '@/components/content/media-image'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getNewsList } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Noticias', path: '/noticias' })

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function value(params: Record<string, string | string[] | undefined>, key: string): string | undefined {
  const raw = params[key]
  return typeof raw === 'string' && raw.length > 0 ? raw : undefined
}

export default async function NewsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const page = Number(value(params, 'page') ?? '1')
  const result = await getNewsList({ page: Number.isInteger(page) ? page : 1, pageSize: 12 }).catch(() => null)
  const news = (result?.data ?? []) as News[]
  const meta = result?.meta

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Noticias' }]} />
      <PageHeader
        title="Noticias"
        description="Publicaciones recientes de la Corporación."
        actions={<Link href="/noticias/rss.xml" className="font-body text-body font-semibold text-link hover:underline">Suscribirse al RSS</Link>}
      />
      {news.length === 0 ? (
        <EmptyState title="Aún no hay noticias publicadas" />
      ) : (
        <ContentGrid>
          {news.map((item) => (
            <ContentCard
              key={item.id}
              title={item.title}
              href={`/noticias/${item.slug}`}
              summary={item.excerpt}
              image={<MediaImage mediaId={item.coverMediaId} alt={item.title} />}
              meta={
                <>
                  <time dateTime={item.publishedAt} className="font-body text-body text-muted">{formatDate(item.publishedAt)}</time>
                  {item.categories[0] === undefined ? null : <span className="font-body text-body text-muted">{item.categories[0].name}</span>}
                </>
              }
            />
          ))}
        </ContentGrid>
      )}
      {meta !== undefined && meta.totalPages > 1 ? (
        <nav aria-label="Paginación de noticias" className="flex items-center justify-between">
          {meta.page > 1 ? <Link href={`/noticias?page=${meta.page - 1}`} className="font-body text-body font-semibold text-link hover:underline">Anterior</Link> : <span />}
          <span className="font-body text-body text-muted">Página {meta.page} de {meta.totalPages}</span>
          {meta.page < meta.totalPages ? <Link href={`/noticias?page=${meta.page + 1}`} className="font-body text-body font-semibold text-link hover:underline">Siguiente</Link> : <span />}
        </nav>
      ) : null}
    </div>
  )
}
