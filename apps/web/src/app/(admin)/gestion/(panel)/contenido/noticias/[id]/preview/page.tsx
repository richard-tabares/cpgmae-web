import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { newsResponseSchema } from '@cpgmae/contracts/content'
import { Badge } from '@/components/ui'
import { DocumentAttachments } from '@/components/content/document-attachments'
import { MediaImage } from '@/components/content/media-image'
import { NewsImageGallery } from '@/components/content/news-image-gallery'
import { RichText } from '@/components/content/rich-text'
import { PageHeader } from '@/components/content/page-header'
import { StatusBadge } from '@/components/admin/status-badge'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Vista previa de noticia — Panel administrativo CPGMAE',
}

export default async function NewsPreview({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminSession()
  const { id } = await params
  const news = await readAdminDetail(`/admin/news/${id}/preview`, newsResponseSchema)
  if (news === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={news.title}
        eyebrow="Vista previa"
        description={news.excerpt ?? news.url}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={news.status} deleted={news.deletedAt !== null} />
            {news.isFeatured ? <Badge variant="info">Destacada</Badge> : null}
            <Link
              href={`/gestion/contenido/noticias/${news.id}`}
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Editar
            </Link>
            <Link
              href="/gestion/contenido/noticias"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />
      <article className="flex flex-col gap-4 rounded-md border border-border bg-background p-6">
        {news.categories.length === 0 ? null : (
          <p className="flex flex-wrap gap-2">
            {news.categories.map((category) => (
              <Badge key={category.id} variant="neutral">
                {category.name}
              </Badge>
            ))}
          </p>
        )}
        {news.coverMediaId === null ? null : (
          <div className="relative aspect-video overflow-hidden rounded-md">
            <MediaImage mediaId={news.coverMediaId} alt={news.title} size={1280} />
          </div>
        )}
        <p className="font-body text-body text-muted">
          {news.author === null ? 'Sin autor' : news.author}
          {news.source === null ? '' : ` · ${news.source}`}
        </p>
        <RichText html={news.bodyHtml} />
        <NewsImageGallery images={news.images} />
        <DocumentAttachments documents={news.documents} />
      </article>
    </div>
  )
}
