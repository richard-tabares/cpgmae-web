import type { Metadata } from 'next'
import Link from 'next/link'
import {
  newsCategoryListResponseSchema,
  newsTagListResponseSchema,
} from '@cpgmae/contracts/content'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { TaxonomyManager } from '@/features/admin/news/taxonomy-manager'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Categorías y etiquetas — Panel administrativo CPGMAE',
}

export default async function NewsTaxonomiesPage() {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'news:read')) {
    return <Alert variant="error" title="No tienes permisos para ver las taxonomías." />
  }

  const [categoriesResponse, tagsResponse] = await Promise.all([
    readAdmin('/admin/news/categories', newsCategoryListResponseSchema, { pageSize: 100 }),
    readAdmin('/admin/news/tags', newsTagListResponseSchema, { pageSize: 100 }),
  ])

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Categorías y etiquetas"
        description="Organiza las noticias del portal."
        actions={
          <Link
            href="/gestion/contenido/noticias"
            className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
          >
            Volver a noticias
          </Link>
        }
      />
      <TaxonomyManager
        categories={categoriesResponse?.data ?? []}
        tags={tagsResponse?.data ?? []}
        canWrite={hasPermission(session, 'news:write')}
      />
    </div>
  )
}
