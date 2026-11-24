'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  pqrsdAdminDetailResponseSchema,
  pqrsdExtensionInputSchema,
  type PqrsdAdminDetail,
} from '@cpgmae/contracts/pqrsd'
import { Alert, Button, Select, Textarea, useToast } from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'
import { formatDateTime } from '@/lib/dates'
import { PQRSD_EXTENSION_MAX_DAYS, PQRSD_TYPE_LABELS } from './options'

export function PqrsdExtensionForm({
  detail,
  canWrite,
}: {
  detail: PqrsdAdminDetail
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [days, setDays] = useState('1')
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (!canWrite) return null
  if (detail.status === 'respondida' || detail.status === 'cerrada') return null

  if (detail.extensionCount > 0) {
    return (
      <Alert variant="info" title="Prórroga ya aplicada">
        La PQRSD tiene una única prórroga vigente hasta{' '}
        {formatDateTime(detail.extendedDueAt)}.
        {detail.extensionReason === null ? null : (
          <span className="mt-2 block">Motivo: {detail.extensionReason}</span>
        )}
      </Alert>
    )
  }

  if (detail.effectiveStatus === 'vencida') {
    return (
      <Alert variant="warning" title="PQRSD vencida">
        No se puede prorrogar una PQRSD cuyo plazo ya venció.
      </Alert>
    )
  }

  const maxDays = PQRSD_EXTENSION_MAX_DAYS[detail.type]

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const parsed = pqrsdExtensionInputSchema.safeParse({
      days: Number(days),
      reason: reason.trim(),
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
          `/admin/pqrsd/${detail.id}/extension`,
          parsed.data,
          pqrsdAdminDetailResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Prórroga registrada', variant: 'success' })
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
      <div className="flex flex-col gap-1">
        <h3 className="font-heading text-h4 font-bold text-foreground">Prorrogar plazo</h3>
        <p className="font-body text-body text-muted">
          La prórroga se aplica una sola vez. Para {PQRSD_TYPE_LABELS[detail.type].toLowerCase()},
          el máximo es {maxDays} {maxDays === 1 ? 'día hábil' : 'días hábiles'}.
        </p>
      </div>
      {formError === null ? null : <Alert variant="error" title={formError} />}
      <Select
        name="days"
        label="Días hábiles"
        required
        value={days}
        onChange={(event) => setDays(event.target.value)}
        error={errors.days}
      >
        {Array.from({ length: maxDays }, (_, index) => index + 1).map((value) => (
          <option key={value} value={String(value)}>
            {value} {value === 1 ? 'día' : 'días'}
          </option>
        ))}
      </Select>
      <Textarea
        name="reason"
        label="Motivo"
        required
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        error={errors.reason}
        description="Mínimo 10 caracteres. Queda en el historial y se notifica al ciudadano."
      />
      <Button type="submit" variant="secondary" isLoading={loading} loadingLabel="Prorrogando">
        Registrar prórroga
      </Button>
    </form>
  )
}
