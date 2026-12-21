import type { Metadata } from 'next'
import { directoryEntryListResponseSchema } from '@cpgmae/contracts/content'
import { Alert } from '@/components/ui'
import { ListFilters } from '@/components/admin/list-filters'
import { PageHeader } from '@/components/content/page-header'
import { Pagination } from '@/components/content/pagination'
import { DirectoryManager } from '@/features/admin/directories/directory-manager'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Directorio institucional — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/contenido/directorio'

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'directories:read')) {
    return (
      <Alert variant="error" title="No tienes permisos para ver el directorio institucional." />
    )
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'directories:write')

  const response = await readAdmin('/admin/directories', directoryEntryListResponseSchema, {
    page,
    pageSize: 100,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 100, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Directorio institucional"
        description="Administra los datos de contacto de las dependencias que se publican en el portal."
      />

      <ListFilters
        action={BASE_PATH}
        resetHref={BASE_PATH}
        fields={[
          {
            kind: 'checkbox',
            name: 'includeDeleted',
            label: 'Incluir retirados',
            defaultChecked: includeDeleted,
          },
        ]}
      />

      <p className="font-body text-body text-muted">
        {meta.total} {meta.total === 1 ? 'registro' : 'registros'}
      </p>

      <DirectoryManager entries={items} canWrite={canWrite} />

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        buildHref={(nextPage) => buildListHref(BASE_PATH, params, nextPage)}
      />
    </div>
  )
}
