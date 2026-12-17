'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, ArchiveRestore, Eye, Pencil } from 'lucide-react'
import { z } from 'zod'
import { IconActionButton, IconActionLink } from '@/components/admin/icon-action'
import { ConfirmDialog, useToast } from '@/components/ui'
import { adminMutateVoid } from '@/features/admin/client'
import { PermanentDeleteAction } from '@/features/admin/permanent-delete-action'
import { toUserMessage } from '@/lib/api/errors'

export function ContentRowActions({
  id,
  resource,
  noun,
  deleted,
  title,
  canPurge = false,
  editHref,
  previewHref,
  canWrite,
}: {
  id: string
  resource: 'pages' | 'news'
  noun: string
  deleted: boolean
  title: string
  canPurge?: boolean
  editHref: string
  previewHref: string
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [confirming, setConfirming] = useState(false)
  const [working, setWorking] = useState(false)

  async function handleRetire() {
    setWorking(true)
    try {
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/${resource}/${id}`, z.unknown(), { headers }),
      )
      toast({ title: `${noun} retirada`, variant: 'success' })
      setConfirming(false)
      router.refresh()
    } catch (error) {
      toast({
        title: 'No se pudo retirar',
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(false)
    }
  }

  async function handleRestore() {
    setWorking(true)
    try {
      await adminMutateVoid((api, headers) =>
        api.post(`/admin/${resource}/${id}/restore`, {}, z.unknown(), { headers }),
      )
      toast({ title: `${noun} restaurada`, variant: 'success' })
      router.refresh()
    } catch (error) {
      toast({
        title: 'No se pudo restaurar',
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canWrite ? <IconActionLink href={editHref} icon={Pencil} label="Editar" /> : null}
      <IconActionLink href={previewHref} icon={Eye} label="Vista previa" />
      {canWrite ? (
        deleted ? (
          <IconActionButton
            icon={ArchiveRestore}
            label="Restaurar"
            variant="secondary"
            onClick={() => void handleRestore()}
            isLoading={working}
          />
        ) : (
          <IconActionButton
            icon={Archive}
            label="Retirar"
            variant="danger"
            onClick={() => setConfirming(true)}
          />
        )
      ) : null}
      <PermanentDeleteAction
        path={`/admin/${resource}/${id}/permanent`}
        resourceLabel={noun.toLowerCase()}
        confirmText={title}
        consequences="Se eliminará el registro con sus relaciones y se liberará su URL. Los medios permanecerán en la biblioteca."
        deleted={deleted}
        canPurge={canPurge}
      />
      <ConfirmDialog
        open={confirming}
        title={`Retirar ${noun.toLowerCase()}`}
        description={`La ${noun.toLowerCase()} dejará de ser visible en el portal, pero se conservará para auditoría y podrá restaurarse.`}
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleRetire()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}
