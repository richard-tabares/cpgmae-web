'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import type { Project } from '@cpgmae/contracts/mission'
import { Button, ConfirmDialog, useToast } from '@/components/ui'
import { adminMutateVoid } from '@/features/admin/client'
import { PermanentDeleteAction } from '@/features/admin/permanent-delete-action'
import { toUserMessage } from '@/lib/api/errors'

export function ProjectRowActions({
  project,
  canWrite, canPurge = false,
}: {
  project: Project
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
        api.delete(`/admin/projects/${project.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Proyecto retirado', variant: 'success' })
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
        api.post(`/admin/projects/${project.id}/restore`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Proyecto restaurado', variant: 'success' })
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
          href={`/gestion/planeacion/proyectos/${project.id}`}
          className="inline-flex min-h-11 items-center rounded-md px-2 py-1 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
        >
          Editar
        </Link>
      ) : null}
      {project.deletedAt === null ? (
        <a
          href={`/planes-y-proyectos/proyectos/${project.slug}`}
          className="inline-flex min-h-11 items-center rounded-md px-2 py-1 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
        >
          Ver
        </a>
      ) : null}
      {canWrite ? (
        project.deletedAt === null ? (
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
        path={`/admin/projects/${project.id}/permanent`}
        resourceLabel="proyecto"
        confirmText={project.name}
        consequences="Se eliminará el proyecto y se liberará su URL. Los medios permanecerán en la biblioteca."
        deleted={project.deletedAt !== null}
        canPurge={canPurge}
      />
      <ConfirmDialog
        open={confirming}
        title="Retirar proyecto"
        description="El proyecto dejará de ser visible en el portal. Podrás restaurarlo después."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}
