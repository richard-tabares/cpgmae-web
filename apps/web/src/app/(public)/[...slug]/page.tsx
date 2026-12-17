import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { DocumentAttachments } from '@/components/content/document-attachments'
import { RichText } from '@/components/content/rich-text'
import { getPage } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'
import { orNotFound } from '@/lib/api/errors'

type Props = { params: Promise<{ slug: string[] }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const path = `/${slug.join('/')}`
  const page = await orNotFound(getPage(slug[slug.length - 1] ?? ''))
  if (page === null || page.url !== path)
    return buildMetadata({ title: 'Página no encontrada', path })
  return buildMetadata({
    title: page.metaTitle ?? page.title,
    description: page.metaDescription ?? page.excerpt,
    path,
  })
}

export default async function CatchAllPage({ params }: Props) {
  const { slug } = await params
  const path = `/${slug.join('/')}`
  const page = await orNotFound(getPage(slug[slug.length - 1] ?? ''))
  if (page === null || page.url !== path) notFound()

  return (
    <div className="flex max-w-measure flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: page.title }]} />
      <article className="flex flex-col gap-4">
        <h1 className="font-heading text-h1 font-black text-foreground">{page.title}</h1>
        <p className="font-body text-body text-muted">
          Publicado el <time dateTime={page.publishedAt}>{formatDate(page.publishedAt)}</time>
        </p>
        <RichText html={page.bodyHtml} className="max-w-none" />
        <DocumentAttachments documents={page.documents} />
      </article>
    </div>
  )
}
