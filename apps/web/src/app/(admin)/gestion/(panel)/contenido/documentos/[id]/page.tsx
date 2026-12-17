import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Download } from 'lucide-react'
import {
  documentResponseSchema,
  documentVersionListResponseSchema,
} from '@cpgmae/contracts/content'
import { transparencyLandingResponseSchema } from '@cpgmae/contracts/mission'
import {
  Alert,
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { IconActionLink } from '@/components/admin/icon-action'
import { PageHeader } from '@/components/content/page-header'
import { DocumentForm } from '@/features/admin/documents/document-form'
import { DocumentVersionForm } from '@/features/admin/documents/document-version-form'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin, readAdminDetail, readAdminOrNull } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar documento — Panel administrativo CPGMAE',
}

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export default async function EditDocumentPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'documents:write')) {
    return <Alert variant="error" title="No tienes permisos para editar documentos." />
  }

  const { id } = await params
  const [document, versionsResponse, sectionsResponse] = await Promise.all([
    readAdminDetail(`/admin/documents/${id}`, documentResponseSchema),
    readAdmin(`/admin/documents/${id}/versions`, documentVersionListResponseSchema),
    readAdminOrNull('/admin/transparency/sections', transparencyLandingResponseSchema),
  ])
  if (document === null) notFound()

  const versions = versionsResponse?.data ?? []
  const sections = (sectionsResponse?.data.sections ?? []).map((section) => ({
    code: section.code,
    name: section.name,
  }))

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={document.title}
        description="Edita los metadatos, revisa las versiones o agrega una nueva."
        actions={
          <div className="flex flex-wrap gap-3">
            {document.deletedAt === null ? (
              <a
                href={`/documentos/${document.slug}`}
                className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
              >
                Ver en el portal
              </a>
            ) : null}
            <Link
              href="/gestion/contenido/documentos"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />

      <DocumentForm document={document} sections={sections} />

      <section aria-labelledby="versiones-titulo" className="flex flex-col gap-4">
        <h2 id="versiones-titulo" className="font-heading text-h2 font-bold text-foreground">
          Versiones
        </h2>
        <Table caption="Versiones del documento">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Versión</TableHeaderCell>
              <TableHeaderCell>Publicada</TableHeaderCell>
              <TableHeaderCell>Notas</TableHeaderCell>
              <TableHeaderCell>Descarga</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {versions.map((version) => (
              <TableRow key={version.id}>
                <TableCell>
                  <Badge variant={version.version === document.currentVersion ? 'success' : 'neutral'}>
                    v{version.version}
                    {version.version === document.currentVersion ? ' · actual' : ''}
                  </Badge>
                </TableCell>
                <TableCell>{dateFormatter.format(new Date(version.publishedAt))}</TableCell>
                <TableCell>{version.notes ?? '—'}</TableCell>
                <TableCell>
                  {document.deletedAt === null ? (
                    <IconActionLink
                      href={`/documentos/${document.slug}/versions/${version.version}/download`}
                      icon={Download}
                      label="Descargar"
                      native
                    />
                  ) : (
                    '—'
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {document.deletedAt === null ? (
          <DocumentVersionForm documentId={document.id} />
        ) : (
          <Alert variant="warning" title="Documento retirado">
            Restaura el documento antes de agregar nuevas versiones.
          </Alert>
        )}
      </section>
    </div>
  )
}
