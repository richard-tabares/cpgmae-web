import type { Metadata } from 'next'
import { REPORT_TYPES, reportListResponseSchema, type ReportType } from '@cpgmae/contracts/mission'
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
import { ReportForm } from '@/features/admin/reports/report-form'
import { ReportRowActions } from '@/features/admin/reports/report-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'
import { formatDate } from '@/lib/dates'

export const metadata: Metadata = {
  title: 'Informes — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/planeacion/informes'

const TYPE_LABELS: Record<ReportType, string> = {
  informe_gestion: 'Informe de gestión',
  rendicion_cuentas: 'Rendición de cuentas',
  informe_anual: 'Informe anual',
  otro: 'Otro',
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'reports:read')) {
    return <Alert variant="error" title="No tienes permisos para ver informes." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const type = readParam(params.type)
  const period = readParam(params.period)
  const yearParam = readParam(params.year)
  const year = yearParam !== undefined && /^\d{4}$/.test(yearParam) ? yearParam : undefined
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'reports:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/reports', reportListResponseSchema, {
    page,
    pageSize: 20,
    q,
    type,
    period,
    year,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Informes" description="Administra los informes publicados en el portal." />

      {canWrite ? (
        <section aria-labelledby="nuevo-informe" className="flex flex-col gap-3">
          <h2 id="nuevo-informe" className="font-heading text-h3 font-bold text-foreground">
            Nuevo informe
          </h2>
          <ReportForm />
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar informes.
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
            placeholder: 'Título o periodo',
            defaultValue: q,
          },
          {
            kind: 'select',
            name: 'type',
            label: 'Tipo',
            defaultValue: type ?? '',
            options: [
              { value: '', label: 'Todos' },
              ...REPORT_TYPES.map((value) => ({ value, label: TYPE_LABELS[value] })),
            ],
          },
          {
            kind: 'search',
            name: 'period',
            label: 'Periodo',
            placeholder: 'Ej.: 2025',
            defaultValue: period,
          },
          {
            kind: 'search',
            name: 'year',
            label: 'Año',
            placeholder: '2026',
            defaultValue: yearParam,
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
        {meta.total} {meta.total === 1 ? 'informe' : 'informes'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay informes"
          description="Crea el primer informe para publicarlo en el portal."
        />
      ) : (
        <Table caption="Listado de informes">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Informe</TableHeaderCell>
              <TableHeaderCell>Tipo</TableHeaderCell>
              <TableHeaderCell>Año</TableHeaderCell>
              <TableHeaderCell>Periodo</TableHeaderCell>
              <TableHeaderCell>Publicación</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="font-semibold">{item.title}</span>
                  {item.deletedAt === null ? null : (
                    <Badge variant="error" className="ml-2">
                      Retirado
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{TYPE_LABELS[item.type]}</TableCell>
                <TableCell>{item.year}</TableCell>
                <TableCell>{item.period ?? 'Sin periodo'}</TableCell>
                <TableCell>{formatDate(item.publicationDate)}</TableCell>
                <TableCell>
                  <ReportRowActions report={item} canWrite={canWrite} canPurge={canPurge} />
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
