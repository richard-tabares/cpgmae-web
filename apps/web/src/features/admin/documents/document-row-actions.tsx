'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import type { Document } from '@cpgmae/contracts/content'
import { Button, ConfirmDialog, useToast } from '@/components/ui'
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
        <Link
          href={`/gestion/contenido/documentos/${document.id}`}
          className="inline-flex min-h-11 items-center rounded-md px-2 py-1 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
        >
          Editar
        </Link>
      ) : null}
      {document.deletedAt === null ? (
        <a
          href={`/documentos/${document.slug}/download`}
          className="inline-flex min-h-11 items-center rounded-md px-2 py-1 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
        >
          Descargar
        </a>
      ) : null}
      {canWrite ? (
        document.deletedAt === null ? (
          <Button variant="danger" onClick={() => setConfirming(true)}>
            Retirar
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => void handleRestore()} isLoading={working}>
            Restaurar
          </Button>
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
