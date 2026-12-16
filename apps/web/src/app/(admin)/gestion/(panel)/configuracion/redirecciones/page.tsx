import type { Metadata } from 'next'
import { redirectListResponseSchema } from '@cpgmae/contracts/content'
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
import { RedirectForm } from '@/features/admin/redirects/redirect-form'
import { RedirectRowActions } from '@/features/admin/redirects/redirect-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Redirecciones — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/configuracion/redirecciones'

export default async function RedirectsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'redirects:read')) {
    return <Alert variant="error" title="No tienes permisos para ver redirecciones." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'redirects:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/redirects', redirectListResponseSchema, {
    page,
    pageSize: 20,
    q,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Redirecciones"
        description="Gestiona los envíos 301, 302 y 308 del portal."
      />

      {canWrite ? (
        <section aria-labelledby="nueva-redireccion" className="flex flex-col gap-3">
          <h2 id="nueva-redireccion" className="font-heading text-h3 font-bold text-foreground">
            Nueva redirección
          </h2>
          <div className="rounded-md border border-border bg-background p-4">
            <RedirectForm />
          </div>
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar redirecciones.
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
            placeholder: 'Origen o destino',
            defaultValue: q,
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
        {meta.total} {meta.total === 1 ? 'redirección' : 'redirecciones'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay redirecciones"
          description="Crea una redirección para conservar enlaces antiguos."
        />
      ) : (
        <Table caption="Listado de redirecciones">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Origen</TableHeaderCell>
              <TableHeaderCell>Destino</TableHeaderCell>
              <TableHeaderCell>Código</TableHeaderCell>
              <TableHeaderCell>Motivo</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="break-all font-mono text-body">{item.fromPath}</span>
                </TableCell>
                <TableCell>
                  <span className="break-all font-mono text-body">{item.toPath}</span>
                </TableCell>
                <TableCell>{item.statusCode}</TableCell>
                <TableCell>{item.reason ?? '—'}</TableCell>
                <TableCell>
                  {item.deletedAt === null ? (
                    <Badge variant="success">Activa</Badge>
                  ) : (
                    <Badge variant="error">Retirada</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <RedirectRowActions redirect={item} canWrite={canWrite} canPurge={canPurge} />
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
