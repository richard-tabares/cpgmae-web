import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { menuResponseSchema } from '@cpgmae/contracts/content'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { MenuForm } from '@/features/admin/menus/menu-form'
import { MenuItemsManager } from '@/features/admin/menus/menu-items-manager'
import { MenuRowActions } from '@/features/admin/menus/menu-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar menú — Panel administrativo CPGMAE',
}

export default async function EditMenuPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'menus:read')) {
    return <Alert variant="error" title="No tienes permisos para ver menús." />
  }

  const { id } = await params
  const menu = await readAdminDetail(`/admin/menus/${id}`, menuResponseSchema)
  if (menu === null) notFound()

  const canWrite = hasPermission(session, 'menus:write') && menu.deletedAt === null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={menu.name}
        description="Edita los datos del menú y administra sus ítems."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <MenuRowActions menu={menu} canWrite={hasPermission(session, 'menus:write')} />
            <Link
              href="/gestion/configuracion/menus"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />

      {menu.deletedAt === null ? (
        <MenuForm menu={menu} />
      ) : (
        <Alert variant="warning" title="Menú retirado">
          Restaura el menú para editar sus datos e ítems.
        </Alert>
      )}

      {canWrite ? null : (
        <Alert variant="info" title="Modo de solo lectura">
          No puedes modificar los ítems de este menú.
        </Alert>
      )}

      <MenuItemsManager menu={menu} canWrite={canWrite} />
    </div>
  )
}
