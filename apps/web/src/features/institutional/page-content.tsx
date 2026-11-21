import type { Metadata } from 'next'
import type { Page } from '@cpgmae/contracts/content'
import { RichText } from '@/components/content/rich-text'
import { EmptyState } from '@/components/ui/empty-state'
import { getPage } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'

export function institutionalMetadata(title: string, path: string, description?: string): Metadata {
  return buildMetadata({ title, path, description })
}

export async function InstitutionalPageContent({
  slug,
  title,
  description,
}: {
  slug: string
  title: string
  description?: string
}) {
  let page: Page | null = null
  try {
    page = await getPage(slug)
  } catch {
    page = null
  }

  if (page === null) {
    return (
      <EmptyState
        title="Contenido en preparación"
        description="La entidad está actualizando esta página. Consulta la sección de Transparencia o comunícate por los canales de atención."
      />
    )
  }

  return (
    <article className="flex max-w-measure flex-col gap-4">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-h1 font-black text-foreground">{page.title || title}</h1>
        <p className="font-body text-body text-muted">
          Publicado el <time dateTime={page.publishedAt}>{formatDate(page.publishedAt)}</time>
        </p>
        {description === undefined ? null : (
          <p className="font-body text-lead text-muted">{description}</p>
        )}
      </header>
      <RichText html={page.bodyHtml} className="max-w-none" />
    </article>
  )
}
