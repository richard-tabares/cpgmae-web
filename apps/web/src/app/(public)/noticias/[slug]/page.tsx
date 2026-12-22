import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { DocumentAttachments } from '@/components/content/document-attachments'
import { MediaImage } from '@/components/content/media-image'
import { NewsImageGallery } from '@/components/content/news-image-gallery'
import { RichText } from '@/components/content/rich-text'
import { JsonLd } from '@/components/seo/json-ld'
import { getNews } from '@/lib/api/content'
import { getLayoutData, readStringSetting } from '@/features/layout/api'
import { formatDate } from '@/lib/dates'
import { APP_NAME } from '@/lib/app-info'
import { newsArticleJsonLd } from '@/lib/seo/json-ld'
import { buildMetadata } from '@/lib/seo/metadata'
import { orNotFound } from '@/lib/api/errors'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const news = await orNotFound(getNews(slug))
  if (news === null)
    return buildMetadata({ title: 'Noticia no encontrada', path: `/noticias/${slug}` })
  return buildMetadata({
    title: news.title,
    description: news.excerpt,
    path: news.url,
    image: news.coverMediaId === null ? undefined : `/api/v1/media/${news.coverMediaId}`,
  })
}

export default async function NewsDetailPage({ params }: Props) {
  const { slug } = await params
  const news = await orNotFound(getNews(slug))
  if (news === null) notFound()
  const { settings } = await getLayoutData()
  const publisherName = readStringSetting(settings, 'site.name') ?? APP_NAME

  return (
    <article className="flex flex-col gap-5">
      <JsonLd data={newsArticleJsonLd(news, publisherName)} />
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Noticias', href: '/noticias' },
          { label: news.title },
        ]}
      />
      <header className="flex flex-col gap-3">
        <p className="font-body text-body text-muted">
          <time dateTime={news.publishedAt}>{formatDate(news.publishedAt)}</time>
          {news.categories[0] === undefined ? null : ` · ${news.categories[0].name}`}
        </p>
        <h1 className="font-heading text-h1 font-black text-foreground">{news.title}</h1>
        {news.excerpt === null ? null : (
          <p className="font-body text-lead text-muted">{news.excerpt}</p>
        )}
        <p className="font-body text-body text-muted">
          {news.author === null ? null : `Por ${news.author}. `}
          {news.source === null ? null : `Fuente: ${news.source}.`}
        </p>
      </header>
      {news.coverMediaId === null ? null : (
        <div className="aspect-video overflow-hidden rounded-md border border-border">
          <MediaImage mediaId={news.coverMediaId} alt={news.title} size={1280} priority />
        </div>
      )}
      <RichText html={news.bodyHtml} className="max-w-none" />
      <NewsImageGallery images={news.images} />
      <DocumentAttachments documents={news.documents} />
      {news.tags.length === 0 ? null : (
        <ul className="flex flex-wrap gap-2" aria-label="Etiquetas">
          {news.tags.map((tag) => (
            <li key={tag.id}>
              <Link
                href={`/noticias/etiqueta/${tag.slug}`}
                className="rounded-full bg-surface px-3 py-1 font-body text-body text-foreground hover:underline"
              >
                {tag.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
