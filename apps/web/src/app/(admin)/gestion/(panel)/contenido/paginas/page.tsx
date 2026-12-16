import type { Metadata } from 'next'
import Link from 'next/link'
import { PAGE_SECTIONS, pageListResponseSchema } from '@cpgmae/contracts/content'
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
import { StatusBadge } from '@/components/admin/status-badge'
import { PageHeader } from '@/components/content/page-header'
import { Pagination } from '@/components/content/pagination'
import { ContentRowActions } from '@/features/admin/content/content-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Páginas — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/contenido/paginas'

const SECTION_LABELS: Record<string, string> = {
  institucional: 'Institucional',
  transparencia: 'Transparencia',
  atencion: 'Atención y servicios',
  participa: 'Participa',
  planes: 'Planes y proyectos',
  'datos-abiertos': 'Datos abiertos',
  politicas: 'Políticas',
  otra: 'Otra',
}

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export default async function PagesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'pages:read')) {
    return <Alert variant="error" title="No tienes permisos para ver páginas." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const section = readParam(params.section)
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'pages:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/pages', pageListResponseSchema, {
    page,
    pageSize: 20,
    q,
    section,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Páginas"
        description="Administra las páginas de contenido del portal."
        actions={
          canWrite ? (
            <Link
              href={`${BASE_PATH}/nueva`}
              className="inline-flex min-h-11 items-center rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse"
            >
              Nueva página
            </Link>
          ) : undefined
        }
      />

      <ListFilters
        action={BASE_PATH}
        resetHref={BASE_PATH}
        fields={[
          {
            kind: 'search',
            name: 'q',
            label: 'Buscar',
            placeholder: 'Título de la página',
            defaultValue: q,
          },
          {
            kind: 'select',
            name: 'section',
            label: 'Sección',
            defaultValue: section ?? '',
            options: [
              { value: '', label: 'Todas' },
              ...PAGE_SECTIONS.map((value) => ({
                value,
                label: SECTION_LABELS[value] ?? value,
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
        {meta.total} {meta.total === 1 ? 'página' : 'páginas'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay páginas"
          description="Crea la primera página para publicar contenido en el portal."
          action={
            canWrite ? (
              <Link
                href={`${BASE_PATH}/nueva`}
                className="inline-flex min-h-11 items-center rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse focus-visible:focus-ring-inverse"
              >
                Nueva página
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Table caption="Listado de páginas">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Título</TableHeaderCell>
              <TableHeaderCell>Sección</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Actualizada</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="font-semibold">{item.title}</span>
                  <span className="block text-muted">{item.url}</span>
                </TableCell>
                <TableCell>{SECTION_LABELS[item.section] ?? item.section}</TableCell>
                <TableCell>
                  <StatusBadge status={item.status} deleted={item.deletedAt !== null} />
                </TableCell>
                <TableCell>{dateFormatter.format(new Date(item.updatedAt))}</TableCell>
                <TableCell>
                  <ContentRowActions
                    id={item.id}
                    title={item.title}
                    resource="pages"
                    noun="Página"
                    deleted={item.deletedAt !== null}
                    editHref={`${BASE_PATH}/${item.id}`}
                    previewHref={`${BASE_PATH}/${item.id}/preview`}
                    canWrite={canWrite} canPurge={canPurge}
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
