import type { Metadata } from 'next'
import Link from 'next/link'
import {
  newsCategoryListResponseSchema,
  newsListResponseSchema,
} from '@cpgmae/contracts/content'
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
  title: 'Noticias — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/contenido/noticias'

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'news:read')) {
    return <Alert variant="error" title="No tienes permisos para ver noticias." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const category = readParam(params.category)
  const includeDeleted = readBool(params.includeDeleted)
  const featured = readBool(params.featured)
  const canWrite = hasPermission(session, 'news:write')
  const canPurge = hasPermission(session, 'system:all')

  const [response, categoriesResponse] = await Promise.all([
    readAdmin('/admin/news', newsListResponseSchema, {
      page,
      pageSize: 20,
      q,
      category,
      featured: featured || undefined,
      includeDeleted: includeDeleted || undefined,
    }),
    readAdmin('/admin/news/categories', newsCategoryListResponseSchema, { pageSize: 100 }),
  ])

  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }
  const categories = categoriesResponse?.data ?? []

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Noticias"
        description="Administra las noticias, su publicación y sus taxonomías."
        actions={
          <div className="flex flex-wrap gap-3">
            <Link
              href={`${BASE_PATH}/taxonomias`}
              className="inline-flex min-h-11 items-center rounded-md border border-border-control bg-background px-4 py-2 font-body text-body font-semibold text-foreground hover:bg-surface focus-visible:focus-ring"
            >
              Categorías y etiquetas
            </Link>
            {canWrite ? (
              <Link
                href={`${BASE_PATH}/nueva`}
                className="inline-flex min-h-11 items-center rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse"
              >
                Nueva noticia
              </Link>
            ) : null}
          </div>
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
            placeholder: 'Título de la noticia',
            defaultValue: q,
          },
          {
            kind: 'select',
            name: 'category',
            label: 'Categoría',
            defaultValue: category ?? '',
            options: [
              { value: '', label: 'Todas' },
              ...categories.map((item) => ({ value: item.slug, label: item.name })),
            ],
          },
          {
            kind: 'checkbox',
            name: 'featured',
            label: 'Solo destacadas',
            defaultChecked: featured,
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
        {meta.total} {meta.total === 1 ? 'noticia' : 'noticias'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay noticias"
          description="Crea la primera noticia para publicar novedades del portal."
          action={
            canWrite ? (
              <Link
                href={`${BASE_PATH}/nueva`}
                className="inline-flex min-h-11 items-center rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse focus-visible:focus-ring-inverse"
              >
                Nueva noticia
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Table caption="Listado de noticias">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Título</TableHeaderCell>
              <TableHeaderCell>Categorías</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Publicación</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="font-semibold">{item.title}</span>
                  <span className="block text-muted">{item.url}</span>
                  {item.isFeatured ? <span className="block text-link">Destacada</span> : null}
                </TableCell>
                <TableCell>
                  {item.categories.length === 0
                    ? '—'
                    : item.categories.map((entry) => entry.name).join(', ')}
                </TableCell>
                <TableCell>
                  <StatusBadge status={item.status} deleted={item.deletedAt !== null} />
                </TableCell>
                <TableCell>{dateFormatter.format(new Date(item.publishedAt))}</TableCell>
                <TableCell>
                  <ContentRowActions
                    id={item.id}
                    title={item.title}
                    resource="news"
                    noun="Noticia"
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
