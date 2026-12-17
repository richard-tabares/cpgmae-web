'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, ArchiveRestore, Download, Pencil } from 'lucide-react'
import { z } from 'zod'
import type { Document } from '@cpgmae/contracts/content'
import { IconActionButton, IconActionLink } from '@/components/admin/icon-action'
import { ConfirmDialog, useToast } from '@/components/ui'
import { adminMutateVoid } from '@/features/admin/client'
import { PermanentDeleteAction } from '@/features/admin/permanent-delete-action'
import { toUserMessage } from '@/lib/api/errors'

export function DocumentRowActions({
  document,
  canWrite, canPurge = false,
}: {
  document: Document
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
        api.delete(`/admin/documents/${document.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Documento retirado', variant: 'success' })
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
        api.post(`/admin/documents/${document.id}/restore`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Documento restaurado', variant: 'success' })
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
          href={`/gestion/contenido/documentos/${document.id}`}
          icon={Pencil}
          label="Editar"
        />
      ) : null}
      {document.deletedAt === null ? (
        <IconActionLink
          href={`/documentos/${document.slug}/download`}
          icon={Download}
          label="Descargar"
          native
        />
      ) : null}
      {canWrite ? (
        document.deletedAt === null ? (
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
        path={`/admin/documents/${document.id}/permanent`}
        resourceLabel="documento"
        confirmText={document.title}
        consequences="Se eliminarán también las versiones del documento. Los archivos permanecerán en Medios."
        deleted={document.deletedAt !== null}
        canPurge={canPurge}
      />
      <ConfirmDialog
        open={confirming}
        title="Retirar documento"
        description="El documento dejará de ser visible y sus archivos pasarán a privados. Podrás restaurarlo después."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}
