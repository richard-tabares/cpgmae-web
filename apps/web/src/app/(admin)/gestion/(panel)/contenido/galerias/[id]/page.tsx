import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { galleryResponseSchema } from '@cpgmae/contracts/content'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { GalleryForm } from '@/features/admin/galleries/gallery-form'
import { GalleryItemsManager } from '@/features/admin/galleries/gallery-items-manager'
import { GalleryRowActions } from '@/features/admin/galleries/gallery-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar galería — Panel administrativo CPGMAE',
}

export default async function EditGalleryPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'galleries:read')) {
    return <Alert variant="error" title="No tienes permisos para ver galerías." />
  }

  const { id } = await params
  const gallery = await readAdminDetail(`/admin/galleries/${id}`, galleryResponseSchema)
  if (gallery === null) notFound()

  const canWrite = hasPermission(session, 'galleries:write') && gallery.deletedAt === null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={gallery.title}
        description="Edita la galería y administra sus imágenes."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <GalleryRowActions gallery={gallery} canWrite={hasPermission(session, 'galleries:write')} />
            <Link
              href="/gestion/contenido/galerias"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />

      {gallery.deletedAt === null ? (
        <GalleryForm gallery={gallery} />
      ) : (
        <Alert variant="warning" title="Galería retirada">
          Restaura la galería para editar sus datos e imágenes.
        </Alert>
      )}

      <GalleryItemsManager gallery={gallery} canWrite={canWrite} />
    </div>
  )
}
