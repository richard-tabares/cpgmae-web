'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, ArchiveRestore, Eye, Pencil } from 'lucide-react'
import { z } from 'zod'
import type { Gallery } from '@cpgmae/contracts/content'
import { IconActionButton, IconActionLink } from '@/components/admin/icon-action'
import { ConfirmDialog, useToast } from '@/components/ui'
import { adminMutateVoid } from '@/features/admin/client'
import { PermanentDeleteAction } from '@/features/admin/permanent-delete-action'
import { toUserMessage } from '@/lib/api/errors'

export function GalleryRowActions({
  gallery,
  canWrite, canPurge = false,
}: {
  gallery: Gallery
  canWrite: boolean
  canPurge?: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [confirming, setConfirming] = useState(false)
  const [working, setWorking] = useState(false)

  async function handleDelete() {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/galleries/${gallery.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Galería retirada', variant: 'success' })
      setConfirming(false)
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo retirar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  async function handleRestore() {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.post(`/admin/galleries/${gallery.id}/restore`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Galería restaurada', variant: 'success' })
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo restaurar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canWrite ? (
        <IconActionLink
          href={`/gestion/contenido/galerias/${gallery.id}`}
          icon={Pencil}
          label="Editar"
        />
      ) : null}
      {gallery.deletedAt === null ? (
        <IconActionLink href={`/galeria/${gallery.slug}`} icon={Eye} label="Ver" native />
      ) : null}
      {canWrite ? (
        gallery.deletedAt === null ? (
          <IconActionButton
            icon={Archive}
            label="Retirar"
            variant="danger"
            onClick={() => setConfirming(true)}
          />
        ) : (
          <IconActionButton
            icon={ArchiveRestore}
            label="Restaurar"
            variant="secondary"
            onClick={() => void handleRestore()}
            isLoading={working}
          />
        )
      ) : null}
      <PermanentDeleteAction
        path={`/admin/galleries/${gallery.id}/permanent`}
        resourceLabel="galería"
        confirmText={gallery.title}
        consequences="Se eliminarán la galería y sus imágenes asociadas. Los medios permanecerán en la biblioteca."
        deleted={gallery.deletedAt !== null}
        canPurge={canPurge}
      />
      <ConfirmDialog
        open={confirming}
        title="Retirar galería"
        description="La galería dejará de ser visible en el portal. Podrás restaurarla después."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}
