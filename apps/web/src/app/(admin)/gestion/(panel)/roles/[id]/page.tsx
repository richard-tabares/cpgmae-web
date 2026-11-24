import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  permissionListResponseSchema,
  rolePermissionsResponseSchema,
  roleResponseSchema,
} from '@cpgmae/contracts/rbac'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { hasPermission } from '@/features/admin/permissions'
import { RoleForm } from '@/features/admin/roles/role-form'
import { RolePermissionsForm } from '@/features/admin/roles/role-permissions-form'
import { readAdminDetail, readAdminOrNull } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar rol — Panel administrativo CPGMAE',
}

export default async function EditRolePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'roles:read')) {
    return <Alert variant="error" title="No tienes permisos para ver roles." />
  }

  const { id } = await params
  const [role, selected, all] = await Promise.all([
    readAdminDetail(`/admin/roles/${id}`, roleResponseSchema),
    readAdminOrNull(`/admin/roles/${id}/permissions`, rolePermissionsResponseSchema),
    readAdminOrNull('/admin/permissions', permissionListResponseSchema, {
      page: 1,
      pageSize: 100,
    }),
  ])
  if (role === null) notFound()

  const selectedIds = selected?.data.map((permission) => permission.id) ?? []
  const permissions = all?.data ?? []
  const canWrite = hasPermission(session, 'roles:write')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={role.name}
        description={role.description ?? `Rol ${role.slug}`}
        actions={
          <Link
            href="/gestion/roles"
            className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
          >
            Volver al listado
          </Link>
        }
      />

      {role.isSystem ? (
        <Alert variant="info" title="Rol del sistema">
          Este rol no se puede eliminar. Puedes ajustar su nombre, descripción y permisos.
        </Alert>
      ) : null}

      <section aria-labelledby="datos-rol" className="flex flex-col gap-3">
        <h2 id="datos-rol" className="font-heading text-h3 font-bold text-foreground">
          Datos del rol
        </h2>
        <RoleForm role={role} />
      </section>

      <section aria-labelledby="permisos-rol" className="flex flex-col gap-3">
        <h2 id="permisos-rol" className="font-heading text-h3 font-bold text-foreground">
          Permisos
        </h2>
        <RolePermissionsForm
          roleId={role.id}
          permissions={permissions}
          selectedIds={selectedIds}
          canWrite={canWrite}
        />
      </section>
    </div>
  )
}
