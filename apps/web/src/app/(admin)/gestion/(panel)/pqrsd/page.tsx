import type { Metadata } from 'next'
import Link from 'next/link'
import {
  PQRSD_STATUSES,
  PQRSD_TYPES,
  pqrsdAdminAssigneeListResponseSchema,
  pqrsdAdminListResponseSchema,
} from '@cpgmae/contracts/pqrsd'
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
import { buildPqrsdExportHref } from '@/features/admin/pqrsd/export'
import {
  isPqrsdOverdue,
  PQRSD_STATUS_BADGE,
  PQRSD_STATUS_LABELS,
  PQRSD_TYPE_LABELS,
} from '@/features/admin/pqrsd/options'
import { readAdmin, readAdminOrNull } from '@/lib/api/admin'
import { buildListHref, parsePage, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'
import { formatDate } from '@/lib/dates'

export const metadata: Metadata = {
  title: 'Bandeja PQRSD — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/pqrsd'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function oneOf<T extends readonly string[]>(
  values: T,
  value: string | undefined,
): T[number] | undefined {
  return value !== undefined && values.includes(value) ? value : undefined
}

function readDate(value: string | undefined): string | undefined {
  if (value === undefined || !DATE_PATTERN.test(value)) return undefined
  return Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) ? undefined : value
}

export default async function PqrsdInboxPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'pqrsd:read')) {
    return <Alert variant="error" title="No tienes permisos para ver la bandeja PQRSD." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const statusParam = readParam(params.status)
  const typeParam = readParam(params.type)
  const assignedToParam = readParam(params.assignedTo)
  const dueBeforeParam = readParam(params.dueBefore)
  const fromParam = readParam(params.from)
  const toParam = readParam(params.to)
  const status = oneOf(PQRSD_STATUSES, statusParam)
  const type = oneOf(PQRSD_TYPES, typeParam)
  const assignedTo =
    assignedToParam !== undefined && UUID_PATTERN.test(assignedToParam)
      ? assignedToParam
      : undefined
  const dueBefore = readDate(dueBeforeParam)
  const from = readDate(fromParam)
  const to = readDate(toParam)
  const canWrite = hasPermission(session, 'pqrsd:write')
  const canExport = hasPermission(session, 'pqrsd:export')

  const [response, assigneesResponse] = await Promise.all([
    readAdmin('/admin/pqrsd', pqrsdAdminListResponseSchema, {
      page,
      pageSize: 20,
      q,
      status,
      type,
      assignedTo,
      dueBefore,
      from,
      to,
    }),
    readAdminOrNull('/admin/pqrsd/assignees', pqrsdAdminAssigneeListResponseSchema),
  ])
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }
  const assignees = assigneesResponse?.data ?? []

  const invalidFilters = [
    statusParam !== undefined && status === undefined ? 'estado' : null,
    typeParam !== undefined && type === undefined ? 'tipo' : null,
    assignedToParam !== undefined && assignedTo === undefined ? 'responsable' : null,
    dueBeforeParam !== undefined && dueBefore === undefined ? 'vencimiento' : null,
    fromParam !== undefined && from === undefined ? 'desde' : null,
    toParam !== undefined && to === undefined ? 'hasta' : null,
  ].filter((value): value is string => value !== null)

  const exportHref = buildPqrsdExportHref({
    status,
    type,
    assignedTo,
    dueBefore,
    from,
    to,
    q,
  })

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Bandeja PQRSD"
        description="Gestiona solicitudes, plazos, responsables y respuestas públicas."
        actions={
          canExport ? (
            <a
              href={exportHref}
              className="inline-flex min-h-11 items-center rounded-md border border-border-control bg-background px-4 py-2 font-body text-body font-semibold text-foreground hover:bg-surface focus-visible:focus-ring"
            >
              Exportar CSV
            </a>
          ) : null
        }
      />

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
            name: 'q',
            label: 'Buscar',
            placeholder: 'Radicado, asunto o correo',
            defaultValue: q,
          },
          {
            kind: 'select',
            name: 'status',
            label: 'Estado',
            defaultValue: statusParam ?? '',
            options: [
              { value: '', label: 'Todos' },
              ...PQRSD_STATUSES.map((value) => ({
                value,
                label: PQRSD_STATUS_LABELS[value],
              })),
            ],
          },
          {
            kind: 'select',
            name: 'type',
            label: 'Tipo',
            defaultValue: typeParam ?? '',
            options: [
              { value: '', label: 'Todos' },
              ...PQRSD_TYPES.map((value) => ({
                value,
                label: PQRSD_TYPE_LABELS[value],
              })),
            ],
          },
          {
            kind: 'select',
            name: 'assignedTo',
            label: 'Responsable',
            defaultValue: assignedToParam ?? '',
            options: [
              { value: '', label: 'Todos' },
              ...assignees.map((assignee) => ({
                value: assignee.id,
                label: assignee.name,
              })),
            ],
          },
          {
            kind: 'date',
            name: 'from',
            label: 'Recibida desde',
            defaultValue: fromParam,
          },
          {
            kind: 'date',
            name: 'to',
            label: 'Recibida hasta',
            defaultValue: toParam,
          },
          {
            kind: 'date',
            name: 'dueBefore',
            label: 'Vence antes de',
            defaultValue: dueBeforeParam,
          },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-body text-body text-muted">
          {meta.total} {meta.total === 1 ? 'solicitud' : 'solicitudes'}
        </p>
        {canWrite ? (
          <Link
            href="/gestion/pqrsd"
            className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
          >
            Actualizar bandeja
          </Link>
        ) : (
          <span className="font-body text-body text-muted">Modo solo lectura</span>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Sin resultados"
          description="No hay PQRSD que coincidan con los filtros seleccionados."
        />
      ) : (
        <Table caption="Bandeja de PQRSD">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Radicado</TableHeaderCell>
              <TableHeaderCell>Asunto</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Responsable</TableHeaderCell>
              <TableHeaderCell>Recibida</TableHeaderCell>
              <TableHeaderCell>Vence</TableHeaderCell>
              <TableHeaderCell>Detalle</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => {
              const overdue = isPqrsdOverdue(item.effectiveDueAt, item.effectiveStatus)
              return (
                <TableRow key={item.id} className={overdue ? 'bg-error-bg/40' : undefined}>
                  <TableCell>
                    <span className="font-semibold">{item.radicado}</span>
                    <span className="block text-muted">
                      {PQRSD_TYPE_LABELS[item.type]}
                      {item.isAnonymous ? ' · Anónima' : ''}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-80">{item.subject}</TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <Badge variant={PQRSD_STATUS_BADGE[item.effectiveStatus]}>
                        {PQRSD_STATUS_LABELS[item.effectiveStatus]}
                      </Badge>
                      {item.extensionCount > 0 ? (
                        <Badge variant="info">Prorrogada</Badge>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>{item.assignedTo?.name ?? 'Sin asignar'}</TableCell>
                  <TableCell>{formatDate(item.receivedAt)}</TableCell>
                  <TableCell>
                    <span className={overdue ? 'font-semibold text-error' : undefined}>
                      {formatDate(item.effectiveDueAt)}
                    </span>
                    {overdue ? <span className="block text-error">Vencida</span> : null}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`${BASE_PATH}/${item.id}`}
                      className="inline-flex min-h-11 items-center rounded-md px-2 py-1 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
                    >
                      Ver detalle
                    </Link>
                  </TableCell>
                </TableRow>
              )
            })}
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
