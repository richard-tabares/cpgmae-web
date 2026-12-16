import type { Metadata } from 'next'
import { faqListResponseSchema } from '@cpgmae/contracts/content'
import { Alert } from '@/components/ui'
import { ListFilters } from '@/components/admin/list-filters'
import { PageHeader } from '@/components/content/page-header'
import { Pagination } from '@/components/content/pagination'
import { FaqManager } from '@/features/admin/faqs/faq-manager'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Preguntas frecuentes — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/contenido/faqs'

export default async function FaqsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'faqs:read')) {
    return <Alert variant="error" title="No tienes permisos para ver preguntas frecuentes." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const category = readParam(params.category)
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'faqs:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/faqs', faqListResponseSchema, {
    page,
    pageSize: 100,
    q,
    category,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 100, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Preguntas frecuentes"
        description="Administra las preguntas frecuentes del portal."
      />

      <ListFilters
        action={BASE_PATH}
        resetHref={BASE_PATH}
        fields={[
          {
            kind: 'search',
            name: 'q',
            label: 'Buscar',
            placeholder: 'Pregunta o respuesta',
            defaultValue: q,
          },
          {
            kind: 'search',
            name: 'category',
            label: 'Categoría',
            placeholder: 'Ej.: PQRSD',
            defaultValue: category,
          },
          {
            kind: 'checkbox',
            name: 'includeDeleted',
            label: 'Incluir retiradas',
            defaultChecked: includeDeleted,
          },
        ]}
      />

      <p className="font-body text-body text-muted">
        {meta.total} {meta.total === 1 ? 'pregunta' : 'preguntas'}
      </p>

      <FaqManager faqs={items} canWrite={canWrite} canPurge={canPurge} />

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        buildHref={(nextPage) => buildListHref(BASE_PATH, params, nextPage)}
      />
    </div>
  )
}
