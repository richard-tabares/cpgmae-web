import type { Metadata } from 'next'
import Link from 'next/link'
import {
  newsCategoryListResponseSchema,
  newsTagListResponseSchema,
} from '@cpgmae/contracts/content'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { NewsForm } from '@/features/admin/news/news-form'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Nueva noticia — Panel administrativo CPGMAE',
}

export default async function NewNewsPage() {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'news:write')) {
    return <Alert variant="error" title="No tienes permisos para crear noticias." />
  }

  const [categoriesResponse, tagsResponse] = await Promise.all([
    readAdmin('/admin/news/categories', newsCategoryListResponseSchema, { pageSize: 100 }),
    readAdmin('/admin/news/tags', newsTagListResponseSchema, { pageSize: 100 }),
  ])

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Nueva noticia"
        description="Completa el contenido y guarda para publicar o programar."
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
        categories={categoriesResponse?.data ?? []}
        tags={tagsResponse?.data ?? []}
      />
    </div>
  )
}
