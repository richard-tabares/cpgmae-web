import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  newsCategoryListResponseSchema,
  newsResponseSchema,
  newsTagListResponseSchema,
} from '@cpgmae/contracts/content'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { NewsForm } from '@/features/admin/news/news-form'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin, readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar noticia — Panel administrativo CPGMAE',
}

export default async function EditNewsPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'news:write')) {
    return <Alert variant="error" title="No tienes permisos para editar noticias." />
  }

  const { id } = await params
  const [news, categoriesResponse, tagsResponse] = await Promise.all([
    readAdminDetail(`/admin/news/${id}`, newsResponseSchema),
    readAdmin('/admin/news/categories', newsCategoryListResponseSchema, { pageSize: 100 }),
    readAdmin('/admin/news/tags', newsTagListResponseSchema, { pageSize: 100 }),
  ])
  if (news === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={news.title}
        description="Edita el contenido y guarda los cambios."
        actions={
          <Link
            href="/gestion/contenido/noticias"
            className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
          >
            Volver al listado
          </Link>
        }
      />
      <NewsForm
        news={news}
        categories={categoriesResponse?.data ?? []}
        tags={tagsResponse?.data ?? []}
      />
    </div>
  )
}
