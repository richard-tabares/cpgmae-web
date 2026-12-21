import type { Metadata } from 'next'
import {
  transparencyItemsResponseSchema,
  transparencyLandingResponseSchema,
} from '@cpgmae/contracts/mission'
import { Alert, EmptyState } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { hasPermission } from '@/features/admin/permissions'
import { TransparencyManager } from '@/features/admin/transparency/transparency-manager'
import { readAdmin } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Transparencia — Panel administrativo CPGMAE',
}

export default async function TransparencyAdminPage() {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'transparency:read')) {
    return <Alert variant="error" title="No tienes permisos para gestionar Transparencia." />
  }

  const [sectionsResponse, itemsResponse] = await Promise.all([
    readAdmin('/admin/transparency/sections', transparencyLandingResponseSchema),
    readAdmin('/admin/transparency/items', transparencyItemsResponseSchema),
  ])
  const sections = sectionsResponse?.data.sections ?? []
  const items = itemsResponse?.data.items ?? []
  const canWrite = hasPermission(session, 'transparency:write')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Transparencia"
        description="Administra las diez secciones obligatorias, sus subsecciones, los ítems publicados y la justificación de las secciones que no aplican."
      />

      {sections.length === 0 ? (
        <EmptyState
          title="Sin secciones de Transparencia"
          description="No fue posible cargar el catálogo de secciones. Intenta actualizar la página."
        />
      ) : (
        <TransparencyManager sections={sections} items={items} canWrite={canWrite} />
      )}
    </div>
  )
}
