'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import type { Redirect } from '@cpgmae/contracts/content'
import { Button, ConfirmDialog, Dialog, useToast } from '@/components/ui'
import { adminMutateVoid } from '@/features/admin/client'
import { PermanentDeleteAction } from '@/features/admin/permanent-delete-action'
import { toUserMessage } from '@/lib/api/errors'
import { RedirectForm } from './redirect-form'

export function RedirectRowActions({
  redirect,
  canWrite, canPurge = false,
}: {
  redirect: Redirect
  canWrite: boolean
  canPurge?: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [working, setWorking] = useState(false)

  async function handleDelete() {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/redirects/${redirect.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Redirección retirada', variant: 'success' })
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
        api.post(`/admin/redirects/${redirect.id}/restore`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Redirección restaurada', variant: 'success' })
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo restaurar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  if (!canWrite) return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="tertiary" onClick={() => setEditing(true)}>
        Editar
      </Button>
      {redirect.deletedAt === null ? (
        <Button variant="danger" onClick={() => setConfirming(true)}>
          Retirar
        </Button>
      ) : (
        <Button variant="secondary" onClick={() => void handleRestore()} isLoading={working}>
          Restaurar
        </Button>
      )}

      <Dialog
        open={editing}
        onClose={() => setEditing(false)}
        title="Editar redirección"
        size="md"
      >
        <RedirectForm redirect={redirect} onDone={() => setEditing(false)} />
      </Dialog>

      <PermanentDeleteAction
        path={`/admin/redirects/${redirect.id}/permanent`}
        resourceLabel="redirección"
        confirmText={redirect.fromPath}
        consequences="Se eliminará la redirección y se liberará su ruta de origen."
        deleted={redirect.deletedAt !== null}
        canPurge={canPurge}
      />
      <ConfirmDialog
        open={confirming}
        title="Retirar redirección"
        description="La redirección dejará de aplicarse en el portal. Podrás restaurarla después."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}
