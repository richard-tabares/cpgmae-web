import type { Metadata } from 'next'
import {
  NORM_TYPES,
  NORM_VALIDITY_STATUSES,
  normListResponseSchema,
  type Norm,
  type NormType,
  type NormValidityStatus,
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
import { NormForm } from '@/features/admin/norms/norm-form'
import { NormRowActions } from '@/features/admin/norms/norm-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Normas — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/normatividad/normas'

const TYPE_LABELS: Record<NormType, string> = {
  ley: 'Ley',
  decreto: 'Decreto',
  resolucion: 'Resolución',
  acuerdo: 'Acuerdo',
  circular: 'Circular',
  ordenanza: 'Ordenanza',
  otro: 'Otro',
}

const VALIDITY_LABELS: Record<NormValidityStatus, string> = {
  vigente: 'Vigente',
  derogada: 'Derogada',
  modificada: 'Modificada',
  compilada: 'Compilada',
}

const dateFormatter = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' })

function validityVariant(norm: Norm) {
  if (norm.deletedAt !== null) return 'error' as const
  if (norm.validityStatus === 'vigente') return 'success' as const
  if (norm.validityStatus === 'derogada') return 'error' as const
  if (norm.validityStatus === 'modificada') return 'warning' as const
  return 'info' as const
}

export default async function NormsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'norms:read')) {
    return <Alert variant="error" title="No tienes permisos para ver normas." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const type = readParam(params.type)
  const yearParam = readParam(params.year)
  const year = yearParam !== undefined && /^\d{4}$/.test(yearParam) ? yearParam : undefined
  const validityStatus = readParam(params.validityStatus)
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'norms:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/norms', normListResponseSchema, {
    page,
    pageSize: 20,
    q,
    type,
    year,
    validityStatus,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Normas" description="Administra las normas publicadas en el portal." />

      {canWrite ? (
        <section aria-labelledby="nueva-norma" className="flex flex-col gap-3">
          <h2 id="nueva-norma" className="font-heading text-h3 font-bold text-foreground">
            Nueva norma
          </h2>
          <NormForm />
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar normas.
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
            placeholder: 'Título, número o entidad',
            defaultValue: q,
          },
          {
            kind: 'select',
            name: 'type',
            label: 'Tipo',
            defaultValue: type ?? '',
            options: [
              { value: '', label: 'Todos' },
              ...NORM_TYPES.map((value) => ({ value, label: TYPE_LABELS[value] })),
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
            kind: 'select',
            name: 'validityStatus',
            label: 'Vigencia',
            defaultValue: validityStatus ?? '',
            options: [
              { value: '', label: 'Todas' },
              ...NORM_VALIDITY_STATUSES.map((value) => ({
                value,
                label: VALIDITY_LABELS[value],
              })),
            ],
          },
          {
            kind: 'checkbox',
            name: 'includeDeleted',
            label: 'Incluir retiradas',
            defaultChecked: includeDeleted,
          },
        ]}
      />

      <p className="font-body text-body text-muted">
        {meta.total} {meta.total === 1 ? 'norma' : 'normas'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay normas"
          description="Crea la primera norma para publicarla en el portal."
        />
      ) : (
        <Table caption="Listado de normas">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Norma</TableHeaderCell>
              <TableHeaderCell>Entidad</TableHeaderCell>
              <TableHeaderCell>Publicación</TableHeaderCell>
              <TableHeaderCell>Vigencia</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="font-semibold">
                    {TYPE_LABELS[item.type]} {item.number} de {item.year}
                  </span>
                  <span className="block text-muted">{item.epigraph}</span>
                </TableCell>
                <TableCell>{item.issuingEntity}</TableCell>
                <TableCell>{dateFormatter.format(new Date(item.publicationDate))}</TableCell>
                <TableCell>
                  <Badge variant={validityVariant(item)}>
                    {item.deletedAt === null
                      ? VALIDITY_LABELS[item.validityStatus]
                      : 'Retirada'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <NormRowActions norm={item} canWrite={canWrite} canPurge={canPurge} />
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
