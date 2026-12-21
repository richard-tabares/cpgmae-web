import type { Metadata } from 'next'
import {
  PROJECT_STATUSES,
  projectListResponseSchema,
  type ProjectStatus,
} from '@cpgmae/contracts/mission'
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
import { ProjectForm } from '@/features/admin/projects/project-form'
import { ProjectRowActions } from '@/features/admin/projects/project-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'
import { formatDateRange } from '@/lib/dates'
import { formatCurrency } from '@/lib/format'

export const metadata: Metadata = {
  title: 'Proyectos — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/planeacion/proyectos'

const STATUS_LABELS: Record<ProjectStatus, string> = {
  formulacion: 'Formulación',
  en_ejecucion: 'En ejecución',
  terminado: 'Terminado',
  suspendido: 'Suspendido',
  otro: 'Otro',
}

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'projects:read')) {
    return <Alert variant="error" title="No tienes permisos para ver proyectos." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const status = readParam(params.status)
  const yearParam = readParam(params.year)
  const year = yearParam !== undefined && /^\d{4}$/.test(yearParam) ? yearParam : undefined
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'projects:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/projects', projectListResponseSchema, {
    page,
    pageSize: 20,
    q,
    status,
    year,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Proyectos"
        description="Administra los proyectos publicados en el portal."
      />

      {canWrite ? (
        <section aria-labelledby="nuevo-proyecto" className="flex flex-col gap-3">
          <h2 id="nuevo-proyecto" className="font-heading text-h3 font-bold text-foreground">
            Nuevo proyecto
          </h2>
          <ProjectForm />
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar proyectos.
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
            placeholder: 'Nombre del proyecto',
            defaultValue: q,
          },
          {
            kind: 'select',
            name: 'status',
            label: 'Estado',
            defaultValue: status ?? '',
            options: [
              { value: '', label: 'Todos' },
              ...PROJECT_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] })),
            ],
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
        {meta.total} {meta.total === 1 ? 'proyecto' : 'proyectos'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay proyectos"
          description="Crea el primer proyecto para publicarlo en el portal."
        />
      ) : (
        <Table caption="Listado de proyectos">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Proyecto</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Año</TableHeaderCell>
              <TableHeaderCell>Fechas</TableHeaderCell>
              <TableHeaderCell>Presupuesto</TableHeaderCell>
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
                <TableCell>{STATUS_LABELS[item.status]}</TableCell>
                <TableCell>{item.year}</TableCell>
                <TableCell>
                  {formatDateRange(item.startDate, item.endDate) || 'Sin fechas'}
                </TableCell>
                <TableCell>{formatCurrency(item.budget)}</TableCell>
                <TableCell>
                  <ProjectRowActions project={item} canWrite={canWrite} canPurge={canPurge} />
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
