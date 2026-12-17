'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { z } from 'zod'
import type { Role } from '@cpgmae/contracts/rbac'
import { IconActionButton } from '@/components/admin/icon-action'
import { ConfirmDialog, useToast } from '@/components/ui'
import { adminMutateVoid } from '@/features/admin/client'
import { toUserMessage } from '@/lib/api/errors'

export function RoleRowActions({ role, canWrite }: { role: Role; canWrite: boolean }) {
  const router = useRouter()
  const { toast } = useToast()
  const [confirming, setConfirming] = useState(false)
  const [working, setWorking] = useState(false)

  async function handleDelete() {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/roles/${role.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Rol eliminado', variant: 'success' })
      setConfirming(false)
      router.refresh()
    } catch (error) {
      toast({
        title: 'No se pudo eliminar el rol',
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(false)
    }
  }

  if (!canWrite || role.isSystem) return null

  return (
    <>
      <IconActionButton
        icon={Trash2}
        label="Eliminar"
        variant="danger"
        onClick={() => setConfirming(true)}
      />
      <ConfirmDialog
        open={confirming}
        title="Eliminar rol"
        description="El rol se eliminará definitivamente. Solo es posible si no tiene usuarios asignados."
        confirmLabel="Eliminar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirming(false)}
      />
    </>
  )
}
