import type { Metadata } from 'next'
import Link from 'next/link'
import { documentListResponseSchema } from '@cpgmae/contracts/content'
import { transparencyLandingResponseSchema } from '@cpgmae/contracts/mission'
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
import { DocumentRowActions } from '@/features/admin/documents/document-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin, readAdminOrNull } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Documentos — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/contenido/documentos'

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'documents:read')) {
    return <Alert variant="error" title="No tienes permisos para ver documentos." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const documentType = readParam(params.documentType)
  const sectionCode = readParam(params.sectionCode)
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'documents:write')
  const canPurge = hasPermission(session, 'system:all')

  const [response, sectionsResponse] = await Promise.all([
    readAdmin('/admin/documents', documentListResponseSchema, {
      page,
      pageSize: 20,
      q,
      documentType,
      sectionCode,
      includeDeleted: includeDeleted || undefined,
    }),
    readAdminOrNull('/admin/transparency/sections', transparencyLandingResponseSchema),
  ])

  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }
  const sections = sectionsResponse?.data.sections ?? []

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Documentos"
        description="Administra los documentos públicos y sus versiones."
        actions={
          canWrite ? (
            <Link
              href={`${BASE_PATH}/nuevo`}
              className="inline-flex min-h-11 items-center rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse"
            >
              Nuevo documento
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
            placeholder: 'Título del documento',
            defaultValue: q,
          },
          {
            kind: 'search',
            name: 'documentType',
            label: 'Tipo',
            placeholder: 'Ej.: informe',
            defaultValue: documentType,
          },
          {
            kind: 'select',
            name: 'sectionCode',
            label: 'Sección de Transparencia',
            defaultValue: sectionCode ?? '',
            options: [
              { value: '', label: 'Todas' },
              ...sections.map((section) => ({
                value: section.code,
                label: `${section.code} · ${section.name}`,
              })),
            ],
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
        {meta.total} {meta.total === 1 ? 'documento' : 'documentos'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay documentos"
          description="Carga el primer documento para publicarlo en el portal."
          action={
            canWrite ? (
              <Link
                href={`${BASE_PATH}/nuevo`}
                className="inline-flex min-h-11 items-center rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse focus-visible:focus-ring-inverse"
              >
                Nuevo documento
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Table caption="Listado de documentos">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Documento</TableHeaderCell>
              <TableHeaderCell>Tipo</TableHeaderCell>
              <TableHeaderCell>Fecha</TableHeaderCell>
              <TableHeaderCell>Versión</TableHeaderCell>
              <TableHeaderCell>Secciones</TableHeaderCell>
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
                <TableCell>{item.documentType}</TableCell>
                <TableCell>{item.publicationDate}</TableCell>
                <TableCell>{item.currentVersion}</TableCell>
                <TableCell>{item.transparencySectionCodes.join(', ') || '—'}</TableCell>
                <TableCell>
                  {item.deletedAt === null ? (
                    <Badge variant="success">Publicado</Badge>
                  ) : (
                    <Badge variant="error">Retirado</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <DocumentRowActions document={item} canWrite={canWrite} canPurge={canPurge} />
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
