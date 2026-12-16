'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import type { Norm } from '@cpgmae/contracts/mission'
import { Button, ConfirmDialog, useToast } from '@/components/ui'
import { adminMutateVoid } from '@/features/admin/client'
import { PermanentDeleteAction } from '@/features/admin/permanent-delete-action'
import { toUserMessage } from '@/lib/api/errors'

export function NormRowActions({ norm, canWrite, canPurge = false }: { norm: Norm; canWrite: boolean; canPurge?: boolean }) {
  const router = useRouter()
  const { toast } = useToast()
  const [confirming, setConfirming] = useState(false)
  const [working, setWorking] = useState(false)

  async function handleDelete() {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/norms/${norm.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Norma retirada', variant: 'success' })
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
        api.post(`/admin/norms/${norm.id}/restore`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Norma restaurada', variant: 'success' })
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
          href={`/gestion/normatividad/normas/${norm.id}`}
          className="inline-flex min-h-11 items-center rounded-md px-2 py-1 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
        >
          Editar
        </Link>
      ) : null}
      {norm.deletedAt === null ? (
        <a
          href={`/normatividad/${norm.slug}`}
          className="inline-flex min-h-11 items-center rounded-md px-2 py-1 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
        >
          Ver
        </a>
      ) : null}
      {canWrite ? (
        norm.deletedAt === null ? (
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
        path={`/admin/norms/${norm.id}/permanent`}
        resourceLabel="norma"
        confirmText={norm.epigraph}
        consequences="Se eliminará la norma y se liberará su URL. No se permite si tiene comentarios normativos."
        deleted={norm.deletedAt !== null}
        canPurge={canPurge}
      />
      <ConfirmDialog
        open={confirming}
        title="Retirar norma"
        description="La norma dejará de ser visible en el portal. Podrás restaurarla después."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}
