import type { Metadata } from 'next'
import { roleListResponseSchema } from '@cpgmae/contracts/rbac'
import { userListResponseSchema } from '@cpgmae/contracts/users'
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
import { UserForm } from '@/features/admin/users/user-form'
import { UserRowActions } from '@/features/admin/users/user-row-actions'
import { readAdmin, readAdminOrNull } from '@/lib/api/admin'
import { buildListHref, parsePage, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'
import { formatDateTime } from '@/lib/dates'

export const metadata: Metadata = {
  title: 'Usuarios — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/usuarios'

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'users:read')) {
    return <Alert variant="error" title="No tienes permisos para ver usuarios." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const isActiveParam = readParam(params.isActive)
  const isActive =
    isActiveParam === 'true' ? true : isActiveParam === 'false' ? false : undefined
  const canWrite = hasPermission(session, 'users:write')
  const canDelete = session.roles.includes('admin')

  const [response, rolesResponse] = await Promise.all([
    readAdmin('/admin/users', userListResponseSchema, {
      page,
      pageSize: 20,
      q,
      isActive,
    }),
    readAdminOrNull('/admin/roles', roleListResponseSchema, { page: 1, pageSize: 100 }),
  ])
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }
  const roles = rolesResponse?.data ?? []

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Usuarios"
        description="Administra las cuentas, sus roles y el acceso al panel."
      />

      {canWrite ? (
        <section aria-labelledby="nuevo-usuario" className="flex flex-col gap-3">
          <h2 id="nuevo-usuario" className="font-heading text-h3 font-bold text-foreground">
            Nuevo usuario
          </h2>
          <UserForm roles={roles} />
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar usuarios.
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
            placeholder: 'Nombre o correo',
            defaultValue: q,
          },
          {
            kind: 'select',
            name: 'isActive',
            label: 'Estado',
            defaultValue: isActiveParam ?? '',
            options: [
              { value: '', label: 'Todos' },
              { value: 'true', label: 'Activos' },
              { value: 'false', label: 'Inactivos' },
            ],
          },
        ]}
      />

      <p className="font-body text-body text-muted">
        {meta.total} {meta.total === 1 ? 'usuario' : 'usuarios'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay usuarios"
          description="Crea la primera cuenta para dar acceso al panel."
        />
      ) : (
        <Table caption="Listado de usuarios">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Usuario</TableHeaderCell>
              <TableHeaderCell>Roles</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Seguridad</TableHeaderCell>
              <TableHeaderCell>Creado</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="font-semibold">{item.name}</span>
                  <span className="block text-muted">{item.email}</span>
                </TableCell>
                <TableCell>
                  {item.roles.length === 0
                    ? 'Sin roles'
                    : item.roles.map((role) => role.name).join(', ')}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    <Badge variant={item.isActive ? 'success' : 'neutral'}>
                      {item.isActive ? 'Activo' : 'Inactivo'}
                    </Badge>
                    {item.mustChangePassword ? (
                      <Badge variant="warning">Cambio de contraseña pendiente</Badge>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>{item.twoFactorEnabled ? 'MFA activo' : 'MFA pendiente'}</TableCell>
                <TableCell>{formatDateTime(item.createdAt)}</TableCell>
                <TableCell>
                  <UserRowActions
                    user={item}
                    roles={roles}
                    canWrite={canWrite}
                    canDelete={canDelete}
                    isSelf={item.id === session.user.id}
                  />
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
