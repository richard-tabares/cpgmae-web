'use client'

import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { z } from 'zod'
import { IconActionButton } from '@/components/admin/icon-action'
import { Alert, Button, Dialog, TextField, useToast } from '@/components/ui'
import { adminMutateVoid } from '@/features/admin/client'
import { toUserMessage } from '@/lib/api/errors'

export type PermanentDeleteActionProps = {
  path: string
  resourceLabel: string
  confirmText: string
  consequences: ReactNode
  deleted: boolean
  canPurge: boolean
}

export function PermanentDeleteAction({
  path,
  resourceLabel,
  confirmText,
  consequences,
  deleted,
  canPurge,
}: PermanentDeleteActionProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [working, setWorking] = useState(false)

  if (!deleted || !canPurge) return null

  const confirmed = confirmation.trim() === confirmText.trim()

  function openDialog() {
    setConfirmation('')
    setError(null)
    setOpen(true)
  }

  async function handleDelete() {
    if (!confirmed) return
    setWorking(true)
    setError(null)
    try {
      await adminMutateVoid((api, headers) =>
        api.delete(path, z.unknown(), { headers }),
      )
      toast({ title: 'Eliminado definitivamente', variant: 'success' })
      setOpen(false)
      router.refresh()
    } catch (caught) {
      setError(toUserMessage(caught))
    } finally {
      setWorking(false)
    }
  }

  return (
    <>
      <IconActionButton
        icon={Trash2}
        label="Eliminar definitivamente"
        variant="danger"
        onClick={openDialog}
      />
      <Dialog
        open={open}
        onClose={() => {
          if (!working) setOpen(false)
        }}
        title={`Eliminar definitivamente ${resourceLabel}`}
        description="Esta acción es irreversible y no permite restauración."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={working}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => void handleDelete()}
              disabled={!confirmed}
              isLoading={working}
              loadingLabel="Eliminando"
            >
              Eliminar definitivamente
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {error === null ? null : <Alert variant="error" title={error} />}
          <div className="font-body text-body text-foreground">{consequences}</div>
          <TextField
            name="permanent-delete-confirmation"
            label={`Escribe "${confirmText}" para confirmar`}
            required
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
            description="Debe coincidir exactamente para habilitar la eliminación."
          />
        </div>
      </Dialog>
    </>
  )
}
