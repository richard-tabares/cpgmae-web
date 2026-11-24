import type { Metadata } from 'next'
import Link from 'next/link'
import { roleListResponseSchema } from '@cpgmae/contracts/rbac'
import {
  Alert,
  Badge,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { ListFilters } from '@/components/admin/list-filters'
import { PageHeader } from '@/components/content/page-header'
import { Pagination } from '@/components/content/pagination'
import { hasPermission } from '@/features/admin/permissions'
import { RoleForm } from '@/features/admin/roles/role-form'
import { RoleRowActions } from '@/features/admin/roles/role-row-actions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Roles y permisos — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/roles'

export default async function RolesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'roles:read')) {
    return <Alert variant="error" title="No tienes permisos para ver roles." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const canWrite = hasPermission(session, 'roles:write')

  const response = await readAdmin('/admin/roles', roleListResponseSchema, {
    page,
    pageSize: 20,
    q,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Roles y permisos"
        description="Define los roles del panel y los permisos que otorgan."
      />

      {canWrite ? (
        <section aria-labelledby="nuevo-rol" className="flex flex-col gap-3">
          <h2 id="nuevo-rol" className="font-heading text-h3 font-bold text-foreground">
            Nuevo rol
          </h2>
          <RoleForm />
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar roles.
        </Alert>
      )}

      <ListFilters
        action={BASE_PATH}
        resetHref={BASE_PATH}
        fields={[
          {
            kind: 'search',
            name: 'q',
            label: 'Buscar',
            placeholder: 'Nombre o slug',
            defaultValue: q,
          },
        ]}
      />

      <p className="font-body text-body text-muted">
        {meta.total} {meta.total === 1 ? 'rol' : 'roles'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay roles"
          description="Crea el primer rol para asignar permisos a los usuarios."
        />
      ) : (
        <Table caption="Listado de roles">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Rol</TableHeaderCell>
              <TableHeaderCell>Descripción</TableHeaderCell>
              <TableHeaderCell>Tipo</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="font-semibold">{item.name}</span>
                  <span className="block text-muted">{item.slug}</span>
                </TableCell>
                <TableCell>{item.description ?? '—'}</TableCell>
                <TableCell>
                  {item.isSystem ? (
                    <Badge variant="info">Sistema</Badge>
                  ) : (
                    <Badge variant="neutral">Personalizado</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/gestion/roles/${item.id}`}
                      className="inline-flex min-h-11 items-center rounded-md px-2 py-1 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
                    >
                      {canWrite ? 'Editar' : 'Ver'}
                    </Link>
                    <RoleRowActions role={item} canWrite={canWrite} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        buildHref={(nextPage) => buildListHref(BASE_PATH, params, nextPage)}
      />
    </div>
  )
}
