'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  pqrsdAdminDetailResponseSchema,
  pqrsdAdminMessageInputSchema,
  type PqrsdAdminDetail,
} from '@cpgmae/contracts/pqrsd'
import { Alert, Button, Textarea, useToast } from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'
import { PQRSD_ALLOWED_TRANSITIONS } from './options'

type Visibility = 'public' | 'internal'

export function PqrsdMessageForms({
  detail,
  canWrite,
}: {
  detail: PqrsdAdminDetail
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [publicBody, setPublicBody] = useState('')
  const [internalBody, setInternalBody] = useState('')
  const [errors, setErrors] = useState<Record<Visibility, Record<string, string>>>({
    public: {},
    internal: {},
  })
  const [formErrors, setFormErrors] = useState<Record<Visibility, string | null>>({
    public: null,
    internal: null,
  })
  const [working, setWorking] = useState<Visibility | null>(null)

  if (!canWrite) return null
  if (detail.status === 'cerrada') {
    return (
      <Alert variant="info" title="PQRSD cerrada">
        No se pueden registrar nuevas respuestas ni notas internas.
      </Alert>
    )
  }

  const hasPublicResponse = detail.messages.some(
    (message) => message.visibility === 'public' && message.direction === 'outbound',
  )
  const canRespondPublicly =
    !hasPublicResponse && PQRSD_ALLOWED_TRANSITIONS[detail.status].includes('respondida')

  async function submit(visibility: Visibility, body: string) {
    setErrors((current) => ({ ...current, [visibility]: {} }))
    setFormErrors((current) => ({ ...current, [visibility]: null }))

    const parsed = pqrsdAdminMessageInputSchema.safeParse({ visibility, body })
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === 'string') next[key] = issue.message
      }
      setErrors((current) => ({ ...current, [visibility]: next }))
      return
    }

    try {
      setWorking(visibility)
      await adminMutate((api, headers) =>
        api.post(
          `/admin/pqrsd/${detail.id}/messages`,
          parsed.data,
          pqrsdAdminDetailResponseSchema,
          { headers },
        ),
      )
      toast({
        title: visibility === 'public' ? 'Respuesta pública registrada' : 'Nota interna guardada',
        description:
          visibility === 'public' ? 'La PQRSD quedó marcada como respondida.' : undefined,
        variant: 'success',
      })
      if (visibility === 'public') setPublicBody('')
      else setInternalBody('')
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) {
        setErrors((current) => ({ ...current, [visibility]: fieldErrors }))
      } else {
        setFormErrors((current) => ({
          ...current,
          [visibility]: getFormError(error) ?? toUserMessage(error),
        }))
      }
    } finally {
      setWorking(null)
    }
  }

  function handlePublicSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit('public', publicBody)
  }

  function handleInternalSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit('internal', internalBody)
  }

  return (
    <div className="flex flex-col gap-4">
      {hasPublicResponse ? (
        <Alert variant="info" title="Respuesta pública registrada">
          Esta PQRSD ya tiene una respuesta pública registrada. Puedes agregar notas internas o
          cerrarla.
        </Alert>
      ) : canRespondPublicly ? (
        <form
          onSubmit={handlePublicSubmit}
          noValidate
          className="flex flex-col gap-3 rounded-md border border-border bg-background p-4"
        >
          <div className="flex flex-col gap-1">
            <h3 className="font-heading text-h4 font-bold text-foreground">Respuesta pública</h3>
            <p className="font-body text-body text-muted">
              La respuesta pública marca la PQRSD como respondida y se envía al ciudadano.
            </p>
          </div>
          {formErrors.public === null ? null : (
            <Alert variant="error" title={formErrors.public} />
          )}
          <Textarea
            name="publicBody"
            label="Mensaje público"
            required
            value={publicBody}
            onChange={(event) => setPublicBody(event.target.value)}
            error={errors.public.body}
            description="El texto se conserva si el envío falla para que puedas reintentar."
          />
          <Button type="submit" isLoading={working === 'public'} loadingLabel="Respondiendo">
            Responder públicamente
          </Button>
        </form>
      ) : (
        <Alert variant="info" title="Aún no puedes responder públicamente">
          Asigna un responsable o cambia la PQRSD a “En trámite” para habilitar la respuesta
          pública.
        </Alert>
      )}

      <form
        onSubmit={handleInternalSubmit}
        noValidate
        className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4"
      >
        <div className="flex flex-col gap-1">
          <h3 className="font-heading text-h4 font-bold text-foreground">Nota interna</h3>
          <p className="font-body text-body text-muted">
            Solo la ve el equipo gestor. No cambia el estado ni se publica.
          </p>
        </div>
        {formErrors.internal === null ? null : (
          <Alert variant="error" title={formErrors.internal} />
        )}
        <Textarea
          name="internalBody"
          label="Nota interna"
          required
          value={internalBody}
          onChange={(event) => setInternalBody(event.target.value)}
          error={errors.internal.body}
        />
        <Button
          type="submit"
          variant="secondary"
          isLoading={working === 'internal'}
          loadingLabel="Guardando"
        >
          Guardar nota interna
        </Button>
      </form>
    </div>
  )
}
