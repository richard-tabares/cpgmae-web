import type { Metadata } from 'next'
import Link from 'next/link'
import { transparencyLandingResponseSchema } from '@cpgmae/contracts/mission'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { DocumentForm } from '@/features/admin/documents/document-form'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminOrNull } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Nuevo documento — Panel administrativo CPGMAE',
}

export default async function NewDocumentPage() {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'documents:write')) {
    return <Alert variant="error" title="No tienes permisos para crear documentos." />
  }

  const sectionsResponse = await readAdminOrNull(
    '/admin/transparency/sections',
    transparencyLandingResponseSchema,
  )
  const sections = (sectionsResponse?.data.sections ?? []).map((section) => ({
    code: section.code,
    name: section.name,
  }))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Nuevo documento"
        description="Sube el archivo y completa los metadatos de publicación."
        actions={
          <Link
            href="/gestion/contenido/documentos"
            className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
          >
            Volver al listado
          </Link>
        }
      />
      {sections.length === 0 ? (
        <Alert variant="warning" title="Sin secciones de Transparencia">
          No fue posible cargar las secciones. Sin al menos una, no se puede publicar el documento.
        </Alert>
      ) : null}
      <DocumentForm sections={sections} />
    </div>
  )
}
