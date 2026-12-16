import type { Metadata } from 'next'
import { datasetListResponseSchema } from '@cpgmae/contracts/mission'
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
import { DatasetForm } from '@/features/admin/datasets/dataset-form'
import { DatasetRowActions } from '@/features/admin/datasets/dataset-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'
import { formatDate } from '@/lib/dates'

export const metadata: Metadata = {
  title: 'Datos abiertos — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/planeacion/datasets'

export default async function DatasetsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'datasets:read')) {
    return <Alert variant="error" title="No tienes permisos para ver datasets." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const format = readParam(params.format)
  const yearParam = readParam(params.year)
  const year = yearParam !== undefined && /^\d{4}$/.test(yearParam) ? yearParam : undefined
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'datasets:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/datasets', datasetListResponseSchema, {
    page,
    pageSize: 20,
    q,
    format,
    year,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Datos abiertos"
        description="Administra los datasets y sus recursos publicados en el portal."
      />

      {canWrite ? (
        <section aria-labelledby="nuevo-dataset" className="flex flex-col gap-3">
          <h2 id="nuevo-dataset" className="font-heading text-h3 font-bold text-foreground">
            Nuevo dataset
          </h2>
          <DatasetForm />
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar datasets.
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
            placeholder: 'Nombre del dataset',
            defaultValue: q,
          },
          {
            kind: 'search',
            name: 'format',
            label: 'Formato',
            placeholder: 'Ej.: CSV',
            defaultValue: format,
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
        {meta.total} {meta.total === 1 ? 'dataset' : 'datasets'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay datasets"
          description="Crea el primer dataset para publicarlo en el portal."
        />
      ) : (
        <Table caption="Listado de datasets">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Dataset</TableHeaderCell>
              <TableHeaderCell>Formatos</TableHeaderCell>
              <TableHeaderCell>Licencia</TableHeaderCell>
              <TableHeaderCell>Publicación</TableHeaderCell>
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
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {item.formats.map((entry) => (
                      <Badge key={entry} variant="info">
                        {entry}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell>{item.license}</TableCell>
                <TableCell>{formatDate(item.publicationDate) || 'Sin fecha'}</TableCell>
                <TableCell>
                  <DatasetRowActions dataset={item} canWrite={canWrite} canPurge={canPurge} />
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
