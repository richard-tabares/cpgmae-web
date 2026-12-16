import type { Metadata } from 'next'
import { galleryListResponseSchema } from '@cpgmae/contracts/content'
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
import { GalleryForm } from '@/features/admin/galleries/gallery-form'
import { GalleryRowActions } from '@/features/admin/galleries/gallery-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Galerías — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/contenido/galerias'

export default async function GalleriesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'galleries:read')) {
    return <Alert variant="error" title="No tienes permisos para ver galerías." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'galleries:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/galleries', galleryListResponseSchema, {
    page,
    pageSize: 20,
    q,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Galerías" description="Administra las galerías de imágenes del portal." />

      {canWrite ? (
        <section aria-labelledby="nueva-galeria" className="flex flex-col gap-3">
          <h2 id="nueva-galeria" className="font-heading text-h3 font-bold text-foreground">
            Nueva galería
          </h2>
          <GalleryForm />
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar galerías.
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
            placeholder: 'Título de la galería',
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
        {meta.total} {meta.total === 1 ? 'galería' : 'galerías'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay galerías"
          description="Crea la primera galería para publicar imágenes."
        />
      ) : (
        <Table caption="Listado de galerías">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Título</TableHeaderCell>
              <TableHeaderCell>Imágenes</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="font-semibold">{item.title}</span>
                  <span className="block text-muted">{item.slug}</span>
                </TableCell>
                <TableCell>{item.items.length}</TableCell>
                <TableCell>
                  {item.deletedAt === null ? (
                    <Badge variant="success">Activa</Badge>
                  ) : (
                    <Badge variant="error">Retirada</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <GalleryRowActions gallery={item} canWrite={canWrite} canPurge={canPurge} />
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
