'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import type { Budget } from '@cpgmae/contracts/mission'
import { Button, ConfirmDialog, useToast } from '@/components/ui'
import { adminMutateVoid } from '@/features/admin/client'
import { PermanentDeleteAction } from '@/features/admin/permanent-delete-action'
import { toUserMessage } from '@/lib/api/errors'

export function BudgetRowActions({ budget, canWrite, canPurge = false }: { budget: Budget; canWrite: boolean; canPurge?: boolean }) {
  const router = useRouter()
  const { toast } = useToast()
  const [confirming, setConfirming] = useState(false)
  const [working, setWorking] = useState(false)

  async function handleDelete() {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/budgets/${budget.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Presupuesto retirado', variant: 'success' })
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
        api.post(`/admin/budgets/${budget.id}/restore`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Presupuesto restaurado', variant: 'success' })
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
          href={`/gestion/planeacion/presupuestos/${budget.id}`}
          className="inline-flex min-h-11 items-center rounded-md px-2 py-1 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
        >
          Editar
        </Link>
      ) : null}
      {budget.deletedAt === null ? (
        <a
          href={`/presupuesto/${budget.year}`}
          className="inline-flex min-h-11 items-center rounded-md px-2 py-1 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
        >
          Ver
        </a>
      ) : null}
      {canWrite ? (
        budget.deletedAt === null ? (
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
        path={`/admin/budgets/${budget.id}/permanent`}
        resourceLabel="presupuesto"
        confirmText={String(budget.year)}
        consequences="Se eliminará el presupuesto con todos sus rubros y se liberará su URL."
        deleted={budget.deletedAt !== null}
        canPurge={canPurge}
      />
      <ConfirmDialog
        open={confirming}
        title="Retirar presupuesto"
        description="El presupuesto dejará de ser visible en el portal. Podrás restaurarlo después."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}
