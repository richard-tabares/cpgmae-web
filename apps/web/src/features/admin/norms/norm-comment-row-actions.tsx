'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, X } from 'lucide-react'
import { normCommentResponseSchema, type NormComment } from '@cpgmae/contracts/mission'
import { IconActionButton } from '@/components/admin/icon-action'
import { useToast } from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { toUserMessage } from '@/lib/api/errors'

export function NormCommentRowActions({
  comment,
  canWrite,
}: {
  comment: NormComment
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [working, setWorking] = useState<'aprobado' | 'rechazado' | null>(null)

  async function moderate(status: 'aprobado' | 'rechazado') {
    try {
      setWorking(status)
      await adminMutate((api, headers) =>
        api.patch(
          `/admin/norms/comments/${comment.id}`,
          { status },
          normCommentResponseSchema,
          { headers },
        ),
      )
      toast({
        title: status === 'aprobado' ? 'Comentario aprobado' : 'Comentario rechazado',
        variant: 'success',
      })
      router.refresh()
    } catch (error) {
      toast({
        title: 'No se pudo moderar',
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(null)
    }
  }

  if (!canWrite || comment.commentType !== 'comentario' || comment.status !== 'pendiente') {
    return <span className="font-body text-body text-muted">—</span>
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <IconActionButton
        icon={Check}
        label="Aprobar"
        variant="primary"
        onClick={() => void moderate('aprobado')}
        isLoading={working === 'aprobado'}
        disabled={working !== null}
      />
      <IconActionButton
        icon={X}
        label="Rechazar"
        variant="danger"
        onClick={() => void moderate('rechazado')}
        isLoading={working === 'rechazado'}
        disabled={working !== null}
      />
    </div>
  )
}
