import type { Metadata } from 'next'
import { menuListResponseSchema } from '@cpgmae/contracts/content'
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
import { MenuForm } from '@/features/admin/menus/menu-form'
import { MenuRowActions } from '@/features/admin/menus/menu-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Menús — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/configuracion/menus'

const LOCATION_LABELS: Record<string, string> = {
  header: 'Encabezado',
  footer: 'Pie de página',
  sidebar: 'Lateral',
  other: 'Otro',
}

export default async function MenusPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'menus:read')) {
    return <Alert variant="error" title="No tienes permisos para ver menús." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const location = readParam(params.location)
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'menus:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/menus', menuListResponseSchema, {
    page,
    pageSize: 20,
    q,
    location,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Menús" description="Administra la navegación del portal." />

      {canWrite ? (
        <section aria-labelledby="nuevo-menu" className="flex flex-col gap-3">
          <h2 id="nuevo-menu" className="font-heading text-h3 font-bold text-foreground">
            Nuevo menú
          </h2>
          <MenuForm />
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar menús.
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
            placeholder: 'Nombre del menú',
            defaultValue: q,
          },
          {
            kind: 'select',
            name: 'location',
            label: 'Ubicación',
            defaultValue: location ?? '',
            options: [
              { value: '', label: 'Todas' },
              { value: 'header', label: 'Encabezado' },
              { value: 'footer', label: 'Pie de página' },
              { value: 'sidebar', label: 'Lateral' },
              { value: 'other', label: 'Otro' },
            ],
          },
          {
            kind: 'checkbox',
            name: 'includeDeleted',
            label: 'Incluir retirados',
            defaultChecked: includeDeleted,
          },
        ]}
      />

      <p className="font-body text-body text-muted">
        {meta.total} {meta.total === 1 ? 'menú' : 'menús'}
      </p>

      {items.length === 0 ? (
        <EmptyState title="No hay menús" description="Crea el primer menú para el portal." />
      ) : (
        <Table caption="Listado de menús">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Nombre</TableHeaderCell>
              <TableHeaderCell>Ubicación</TableHeaderCell>
              <TableHeaderCell>Ítems</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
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
                <TableCell>{LOCATION_LABELS[item.location] ?? item.location}</TableCell>
                <TableCell>{item.items.filter((entry) => entry.deletedAt === null).length}</TableCell>
                <TableCell>
                  {item.deletedAt === null ? (
                    <Badge variant="success">Activo</Badge>
                  ) : (
                    <Badge variant="error">Retirado</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <MenuRowActions menu={item} canWrite={canWrite} canPurge={canPurge} />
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
