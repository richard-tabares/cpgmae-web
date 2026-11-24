import type { Metadata } from 'next'
import Link from 'next/link'
import { auditListResponseSchema } from '@cpgmae/contracts/audit'
import {
  Alert,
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
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'
import { formatDateTime } from '@/lib/dates'

export const metadata: Metadata = {
  title: 'Auditoría — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/auditoria'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function toIso(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'audit:read')) {
    return <Alert variant="error" title="No tienes permisos para ver la auditoría." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const actorParam = readParam(params.actorUserId)
  const actorUserId =
    actorParam !== undefined && UUID_PATTERN.test(actorParam) ? actorParam : undefined
  const action = readParam(params.action)
  const entityType = readParam(params.entityType)
  const fromParam = readParam(params.from)
  const toParam = readParam(params.to)
  const from = toIso(fromParam)
  const to = toIso(toParam)
  const invalidFilters = [
    actorParam !== undefined && actorUserId === undefined ? 'actor' : null,
    fromParam !== undefined && from === undefined ? 'desde' : null,
    toParam !== undefined && to === undefined ? 'hasta' : null,
  ].filter((value): value is string => value !== null)

  const response = await readAdmin('/admin/audit', auditListResponseSchema, {
    page,
    pageSize: 20,
    actorUserId,
    action,
    entityType,
    from,
    to,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Auditoría"
        description="Consulta de solo lectura de las mutaciones sensibles del sistema."
      />

      <Alert variant="info" title="Registro de solo lectura">
        Los eventos no se pueden editar ni eliminar desde el panel.
      </Alert>

      {invalidFilters.length === 0 ? null : (
        <Alert variant="warning" title="Algunos filtros no son válidos">
          Revisa {invalidFilters.join(', ')}. El filtro se ignoró para esa búsqueda.
        </Alert>
      )}

      <ListFilters
        action={BASE_PATH}
        resetHref={BASE_PATH}
        fields={[
          {
            kind: 'search',
            name: 'actorUserId',
            label: 'ID del actor',
            placeholder: 'UUID del usuario',
            defaultValue: actorParam,
          },
          {
            kind: 'search',
            name: 'action',
            label: 'Acción',
            placeholder: 'user.created',
            defaultValue: action,
          },
          {
            kind: 'search',
            name: 'entityType',
            label: 'Entidad',
            placeholder: 'users',
            defaultValue: entityType,
          },
          {
            kind: 'search',
            name: 'from',
            label: 'Desde',
            placeholder: 'AAAA-MM-DDTHH:mm',
            defaultValue: fromParam,
          },
          {
            kind: 'search',
            name: 'to',
            label: 'Hasta',
            placeholder: 'AAAA-MM-DDTHH:mm',
            defaultValue: toParam,
          },
        ]}
      />

      <p className="font-body text-body text-muted">
        {meta.total} {meta.total === 1 ? 'evento' : 'eventos'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="Sin resultados de auditoría"
          description="No hay eventos que coincidan con los filtros seleccionados."
        />
      ) : (
        <Table caption="Listado de eventos de auditoría">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Fecha</TableHeaderCell>
              <TableHeaderCell>Acción</TableHeaderCell>
              <TableHeaderCell>Entidad</TableHeaderCell>
              <TableHeaderCell>Actor</TableHeaderCell>
              <TableHeaderCell>Detalle</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{formatDateTime(item.createdAt)}</TableCell>
                <TableCell>
                  <span className="font-semibold">{item.action}</span>
                  <span className="block text-muted">{item.entityType}</span>
                </TableCell>
                <TableCell>{item.entityId ?? '—'}</TableCell>
                <TableCell>{item.actorUserId ?? 'Sistema'}</TableCell>
                <TableCell>
                  <Link
                    href={`${BASE_PATH}/${item.id}`}
                    className="inline-flex min-h-11 items-center rounded-md px-2 py-1 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
                  >
                    Ver detalle
                  </Link>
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
