import type { Metadata } from 'next'
import Image from 'next/image'
import { FileText, ImageOff } from 'lucide-react'
import { mediaListResponseSchema } from '@cpgmae/contracts/media'
import {
  Alert,
  Badge,
  EmptyState,
  Icon,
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
import { MediaRowActions } from '@/features/admin/media/media-row-actions'
import { MediaUploadForm } from '@/features/admin/media/media-upload-form'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Medios — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/contenido/medios'

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`
  return `${(value / (1024 * 1024)).toFixed(1)} MB`
}

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'media:read')) {
    return <Alert variant="error" title="No tienes permisos para ver medios." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const kind = readParam(params.kind)
  const visibility = readParam(params.visibility)
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'media:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/media', mediaListResponseSchema, {
    page,
    pageSize: 20,
    q,
    kind,
    visibility,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Medios"
        description="Biblioteca de imágenes y documentos del portal."
      />

      {canWrite ? <MediaUploadForm /> : <Alert variant="info" title="Solo lectura">No tienes permiso para subir medios.</Alert>}

      <ListFilters
        action={BASE_PATH}
        resetHref={BASE_PATH}
        fields={[
          {
            kind: 'search',
            name: 'q',
            label: 'Buscar',
            placeholder: 'Nombre del archivo',
            defaultValue: q,
          },
          {
            kind: 'select',
            name: 'kind',
            label: 'Tipo',
            defaultValue: kind ?? '',
            options: [
              { value: '', label: 'Todos' },
              { value: 'image', label: 'Imágenes' },
              { value: 'document', label: 'Documentos' },
            ],
          },
          {
            kind: 'select',
            name: 'visibility',
            label: 'Visibilidad',
            defaultValue: visibility ?? '',
            options: [
              { value: '', label: 'Todas' },
              { value: 'public', label: 'Públicos' },
              { value: 'private', label: 'Privados' },
            ],
          },
          {
            kind: 'checkbox',
            name: 'includeDeleted',
            label: 'Incluir eliminados',
            defaultChecked: includeDeleted,
          },
        ]}
      />

      <p className="font-body text-body text-muted">
        {meta.total} {meta.total === 1 ? 'archivo' : 'archivos'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay medios"
          description="Sube imágenes o documentos para reutilizarlos en el portal."
        />
      ) : (
        <Table caption="Biblioteca de medios">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Archivo</TableHeaderCell>
              <TableHeaderCell>Tipo</TableHeaderCell>
              <TableHeaderCell>Visibilidad</TableHeaderCell>
              <TableHeaderCell>Texto alternativo</TableHeaderCell>
              <TableHeaderCell>Tamaño</TableHeaderCell>
              <TableHeaderCell>Subido</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((media) => {
              const isPublic = media.visibility === 'public' && media.deletedAt === null
              return (
                <TableRow key={media.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {media.kind === 'image' && isPublic ? (
                        <Image
                          src={`/api/v1/media/${media.id}/thumbnail/320`}
                          alt={media.altText ?? media.originalName}
                          width={48}
                          height={48}
                          unoptimized
                          className="size-12 rounded-sm object-cover"
                        />
                      ) : (
                        <span className="flex size-12 items-center justify-center rounded-sm bg-surface text-muted">
                          <Icon
                            icon={media.kind === 'image' ? ImageOff : FileText}
                            decorative
                          />
                        </span>
                      )}
                      <div className="flex flex-col">
                        <span className="font-semibold">{media.originalName}</span>
                        <span className="text-muted">{media.mimeType}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{media.kind === 'image' ? 'Imagen' : 'Documento'}</TableCell>
                  <TableCell>
                    <Badge variant={isPublic ? 'success' : 'neutral'}>
                      {isPublic ? 'Público' : 'Privado'}
                    </Badge>
                    {media.deletedAt === null ? null : (
                      <Badge variant="error" className="ml-2">
                        Eliminado
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{media.altText ?? '—'}</TableCell>
                  <TableCell>{formatBytes(media.sizeBytes)}</TableCell>
                  <TableCell>{dateFormatter.format(new Date(media.createdAt))}</TableCell>
                  <TableCell>
                    <MediaRowActions media={media} canWrite={canWrite} canPurge={canPurge} />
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
