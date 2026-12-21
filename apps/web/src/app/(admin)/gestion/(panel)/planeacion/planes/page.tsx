import type { Metadata } from 'next'
import { PLAN_TYPES, planListResponseSchema, type PlanType } from '@cpgmae/contracts/mission'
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
import { PlanForm } from '@/features/admin/plans/plan-form'
import { PlanRowActions } from '@/features/admin/plans/plan-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'
import { formatDateRange } from '@/lib/dates'

export const metadata: Metadata = {
  title: 'Planes — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/planeacion/planes'

const TYPE_LABELS: Record<PlanType, string> = {
  plan_accion: 'Plan de acción',
  plan_desarrollo: 'Plan de desarrollo',
  plan_anticorrupcion: 'Plan anticorrupción',
  otro: 'Otro',
}

export default async function PlansPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'plans:read')) {
    return <Alert variant="error" title="No tienes permisos para ver planes." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const type = readParam(params.type)
  const period = readParam(params.period)
  const yearParam = readParam(params.year)
  const year = yearParam !== undefined && /^\d{4}$/.test(yearParam) ? yearParam : undefined
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'plans:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/plans', planListResponseSchema, {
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
      <PageHeader title="Planes" description="Administra los planes publicados en el portal." />

      {canWrite ? (
        <section aria-labelledby="nuevo-plan" className="flex flex-col gap-3">
          <h2 id="nuevo-plan" className="font-heading text-h3 font-bold text-foreground">
            Nuevo plan
          </h2>
          <PlanForm />
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar planes.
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
            placeholder: 'Nombre o periodo',
            defaultValue: q,
          },
          {
            kind: 'select',
            name: 'type',
            label: 'Tipo',
            defaultValue: type ?? '',
            options: [
              { value: '', label: 'Todos' },
              ...PLAN_TYPES.map((value) => ({ value, label: TYPE_LABELS[value] })),
            ],
          },
          {
            kind: 'search',
            name: 'period',
            label: 'Periodo',
            placeholder: 'Ej.: 2024-2027',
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
        {meta.total} {meta.total === 1 ? 'plan' : 'planes'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay planes"
          description="Crea el primer plan para publicarlo en el portal."
        />
      ) : (
        <Table caption="Listado de planes">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Plan</TableHeaderCell>
              <TableHeaderCell>Tipo</TableHeaderCell>
              <TableHeaderCell>Año</TableHeaderCell>
              <TableHeaderCell>Periodo</TableHeaderCell>
              <TableHeaderCell>Vigencia</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="font-semibold">{item.name}</span>
                  {item.deletedAt === null ? null : (
                    <Badge variant="error" className="ml-2">
                      Retirado
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{TYPE_LABELS[item.type]}</TableCell>
                <TableCell>{item.year}</TableCell>
                <TableCell>{item.period}</TableCell>
                <TableCell>
                  {formatDateRange(item.validityStart, item.validityEnd) || 'Sin vigencia'}
                </TableCell>
                <TableCell>
                  <PlanRowActions plan={item} canWrite={canWrite} canPurge={canPurge} />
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
