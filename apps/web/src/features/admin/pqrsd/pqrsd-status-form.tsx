'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  pqrsdAdminDetailResponseSchema,
  pqrsdStatusChangeInputSchema,
  type PqrsdAdminDetail,
} from '@cpgmae/contracts/pqrsd'
import { Alert, Button, Select, Textarea, useToast } from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'
import { PQRSD_ALLOWED_TRANSITIONS, PQRSD_STATUS_LABELS } from './options'

export function PqrsdStatusForm({
  detail,
  canWrite,
}: {
  detail: PqrsdAdminDetail
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [status, setStatus] = useState('')
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (!canWrite) return null

  const targets = PQRSD_ALLOWED_TRANSITIONS[detail.status]
  const hasPublicResponse = detail.messages.some(
    (message) => message.visibility === 'public' && message.direction === 'outbound',
  )
  const nextStatuses = targets.map((target) => ({
    value: target,
    label: PQRSD_STATUS_LABELS[target],
    disabled:
      (target === 'asignada' && detail.assignedToId === null) ||
      ((target === 'respondida' || target === 'cerrada') && !hasPublicResponse),
  }))
  const requiresResponse = targets.some(
    (target) => (target === 'respondida' || target === 'cerrada') && !hasPublicResponse,
  )

  if (targets.length === 0) {
    return (
      <Alert variant="info" title="Sin cambios de estado disponibles">
        La PQRSD está en un estado final o no tiene transiciones permitidas.
      </Alert>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (status.length === 0) {
      setErrors({ status: 'Selecciona un estado.' })
      return
    }

    const parsed = pqrsdStatusChangeInputSchema.safeParse({
      status,
      reason: reason.trim().length === 0 ? undefined : reason.trim(),
    })
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === 'string') next[key] = issue.message
      }
      setErrors(next)
      return
    }

    try {
      setLoading(true)
      await adminMutate((api, headers) =>
        api.post(
          `/admin/pqrsd/${detail.id}/status`,
          parsed.data,
          pqrsdAdminDetailResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Estado actualizado', variant: 'success' })
      setStatus('')
      setReason('')
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      else setFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className="flex flex-col gap-3 rounded-md border border-border bg-background p-4"
    >
      <h3 className="font-heading text-h4 font-bold text-foreground">Cambiar estado</h3>
      {formError === null ? null : <Alert variant="error" title={formError} />}
      {requiresResponse ? (
        <Alert variant="warning" title="Falta una respuesta pública">
          Para marcar la PQRSD como respondida o cerrarla primero debes registrar una respuesta
          pública.
        </Alert>
      ) : null}
      <Select
        name="status"
        label="Nuevo estado"
        required
        value={status}
        onChange={(event) => setStatus(event.target.value)}
        error={errors.status}
      >
        <option value="">Selecciona un estado</option>
        {nextStatuses.map((target) => (
          <option key={target.value} value={target.value} disabled={target.disabled}>
            {target.label}
            {target.disabled
              ? target.value === 'asignada'
                ? ' (requiere responsable)'
                : ' (requiere respuesta pública)'
              : ''}
          </option>
        ))}
      </Select>
      <Textarea
        name="reason"
        label="Motivo"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        error={errors.reason}
        description="Opcional. Queda registrado en el historial."
      />
      <Button type="submit" variant="secondary" isLoading={loading} loadingLabel="Actualizando">
        Cambiar estado
      </Button>
    </form>
  )
}
