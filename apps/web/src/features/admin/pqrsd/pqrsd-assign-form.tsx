'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  pqrsdAdminDetailResponseSchema,
  pqrsdAssignInputSchema,
  type PqrsdAdminAssignee,
  type PqrsdAdminDetail,
} from '@cpgmae/contracts/pqrsd'
import { Alert, Button, Select, Textarea, useToast } from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

export function PqrsdAssignForm({
  detail,
  assignees,
  canAssign,
}: {
  detail: PqrsdAdminDetail
  assignees: PqrsdAdminAssignee[]
  canAssign: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [assignedTo, setAssignedTo] = useState(detail.assignedToId ?? '')
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (!canAssign) return null
  if (detail.status === 'cerrada') return null
  if (assignees.length === 0) {
    return (
      <Alert variant="warning" title="No hay responsables disponibles">
        Ningún usuario activo tiene permiso para gestionar PQRSD.
      </Alert>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const parsed = pqrsdAssignInputSchema.safeParse({
      assignedTo: assignedTo.length === 0 ? undefined : assignedTo,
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
          `/admin/pqrsd/${detail.id}/assign`,
          parsed.data,
          pqrsdAdminDetailResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Responsable asignado', variant: 'success' })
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
      <h3 className="font-heading text-h4 font-bold text-foreground">Asignar responsable</h3>
      {formError === null ? null : <Alert variant="error" title={formError} />}
      <Select
        name="assignedTo"
        label="Responsable"
        required
        value={assignedTo}
        onChange={(event) => setAssignedTo(event.target.value)}
        error={errors.assignedTo}
        description="Solo se listan personas activas con permiso de gestión de PQRSD."
      >
        <option value="">Selecciona una persona</option>
        {assignees.map((assignee) => (
          <option key={assignee.id} value={assignee.id}>
            {assignee.name} — {assignee.email}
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
      <Button type="submit" isLoading={loading} loadingLabel="Asignando">
        Asignar
      </Button>
    </form>
  )
}
