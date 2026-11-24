'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  createRedirectSchema,
  redirectResponseSchema,
  updateRedirectSchema,
  type Redirect,
} from '@cpgmae/contracts/content'
import { Alert, Button, Select, TextField, useToast } from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

export function RedirectForm({
  redirect,
  onDone,
}: {
  redirect?: Redirect
  onDone?: () => void
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [fromPath, setFromPath] = useState(redirect?.fromPath ?? '')
  const [toPath, setToPath] = useState(redirect?.toPath ?? '')
  const [statusCode, setStatusCode] = useState<'301' | '302' | '308'>(
    redirect === undefined ? '301' : String(redirect.statusCode) as '301' | '302' | '308',
  )
  const [reason, setReason] = useState(redirect?.reason ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const payload = {
      fromPath: fromPath.trim(),
      toPath: toPath.trim(),
      statusCode: Number(statusCode) as 301 | 302 | 308,
      ...(reason.trim().length === 0 ? {} : { reason: reason.trim() }),
    }
    const schema = redirect === undefined ? createRedirectSchema : updateRedirectSchema
    const parsed = schema.safeParse(payload)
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
      if (redirect === undefined) {
        await adminMutate((api, headers) =>
          api.post('/admin/redirects', parsed.data, redirectResponseSchema, { headers }),
        )
        toast({ title: 'Redirección creada', variant: 'success' })
        setFromPath('')
        setToPath('')
        setStatusCode('301')
        setReason('')
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(`/admin/redirects/${redirect.id}`, parsed.data, redirectResponseSchema, {
          headers,
        }),
      )
      toast({ title: 'Redirección actualizada', variant: 'success' })
      onDone?.()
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
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
      {formError === null ? null : <Alert variant="error" title={formError} />}
      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          name="fromPath"
          label="Ruta de origen"
          description="Ruta interna, por ejemplo /pagina-anterior."
          required
          value={fromPath}
          onChange={(event) => setFromPath(event.target.value)}
          error={errors.fromPath}
        />
        <TextField
          name="toPath"
          label="Destino"
          description="Ruta interna o URL HTTP/HTTPS."
          required
          value={toPath}
          onChange={(event) => setToPath(event.target.value)}
          error={errors.toPath}
        />
        <Select
          name="statusCode"
          label="Código de estado"
          value={statusCode}
          onChange={(event) => setStatusCode(event.target.value as '301' | '302' | '308')}
          error={errors.statusCode}
        >
          <option value="301">301 · Permanente</option>
          <option value="302">302 · Temporal</option>
          <option value="308">308 · Permanente con método</option>
        </Select>
        <TextField
          name="reason"
          label="Motivo"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          error={errors.reason}
        />
      </div>
      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        {redirect === undefined ? 'Crear redirección' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
