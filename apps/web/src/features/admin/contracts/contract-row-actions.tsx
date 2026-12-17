'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, ArchiveRestore, Eye, Pencil } from 'lucide-react'
import { z } from 'zod'
import type { Contract } from '@cpgmae/contracts/mission'
import { IconActionButton, IconActionLink } from '@/components/admin/icon-action'
import { ConfirmDialog, useToast } from '@/components/ui'
import { adminMutateVoid } from '@/features/admin/client'
import { PermanentDeleteAction } from '@/features/admin/permanent-delete-action'
import { toUserMessage } from '@/lib/api/errors'

export function ContractRowActions({
  contract,
  canWrite, canPurge = false,
}: {
  contract: Contract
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
        api.delete(`/admin/contracts/${contract.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Contrato retirado', variant: 'success' })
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
        api.post(`/admin/contracts/${contract.id}/restore`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Contrato restaurado', variant: 'success' })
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
          href={`/gestion/normatividad/contratos/${contract.id}`}
          icon={Pencil}
          label="Editar"
        />
      ) : null}
      {contract.deletedAt === null ? (
        <IconActionLink href={`/contratacion/${contract.slug}`} icon={Eye} label="Ver" native />
      ) : null}
      {canWrite ? (
        contract.deletedAt === null ? (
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
        path={`/admin/contracts/${contract.id}/permanent`}
        resourceLabel="contrato"
        confirmText={contract.number}
        consequences="Se eliminará el contrato con sus documentos contractuales y se liberará su URL. Los medios permanecerán en la biblioteca."
        deleted={contract.deletedAt !== null}
        canPurge={canPurge}
      />
      <ConfirmDialog
        open={confirming}
        title="Retirar contrato"
        description="El contrato dejará de ser visible en el portal. Podrás restaurarlo después."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}
