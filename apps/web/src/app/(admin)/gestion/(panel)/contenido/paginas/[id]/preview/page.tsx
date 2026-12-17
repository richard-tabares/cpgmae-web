import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { pageResponseSchema } from '@cpgmae/contracts/content'
import { StatusBadge } from '@/components/admin/status-badge'
import { DocumentAttachments } from '@/components/content/document-attachments'
import { RichText } from '@/components/content/rich-text'
import { PageHeader } from '@/components/content/page-header'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Vista previa de página — Panel administrativo CPGMAE',
}

export default async function PagePreview({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminSession()
  const { id } = await params
  const page = await readAdminDetail(`/admin/pages/${id}/preview`, pageResponseSchema)
  if (page === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={page.title}
        eyebrow="Vista previa"
        description={page.excerpt ?? page.url}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={page.status} deleted={page.deletedAt !== null} />
            <Link
              href={`/gestion/contenido/paginas/${page.id}`}
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Editar
            </Link>
            <Link
              href="/gestion/contenido/paginas"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />
      <article className="flex flex-col gap-6 rounded-md border border-border bg-background p-6">
        <RichText html={page.bodyHtml} />
        <DocumentAttachments documents={page.documents} />
      </article>
    </div>
  )
}
