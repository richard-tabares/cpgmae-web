'use client'

import { useState, type FormEvent } from 'react'
import type { PqrsdPublicRequest } from '@cpgmae/contracts/pqrsd'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/text-field'
import { formatDateTime } from '@/lib/dates'
import { lookupPqrsd, pqrsdAttachmentUrl } from './api'

export function PqrsdLookupForm() {
  const [result, setResult] = useState<PqrsdPublicRequest | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [code, setCode] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const radicadoValue = data.get('radicado')
    const codeValue = data.get('code')
    const radicado = typeof radicadoValue === 'string' ? radicadoValue.trim() : ''
    const consultCode = typeof codeValue === 'string' ? codeValue.trim() : ''
    setStatus('loading')
    setMessage(null)
    setResult(null)
    try {
      const response = await lookupPqrsd(radicado, consultCode)
      setResult(response)
      setCode(consultCode)
      setStatus('idle')
    } catch {
      setStatus('error')
      setMessage('No fue posible consultar la solicitud. Verifica los datos e inténtalo de nuevo.')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-4">
        <TextField name="radicado" label="Número de radicado" required autoComplete="off" />
        <TextField name="code" label="Código de consulta" required autoComplete="off" />
        {message === null ? null : <Alert variant="error" title={message} />}
        <Button type="submit" isLoading={status === 'loading'} loadingLabel="Consultando PQRSD">
          Consultar
        </Button>
      </form>

      {result === null ? null : (
        <section
          aria-live="polite"
          className="flex flex-col gap-4 rounded-md border border-border bg-surface p-6"
        >
          <h2 className="font-heading text-h2 font-bold text-foreground">
            Solicitud {result.radicado}
          </h2>
          <dl className="grid gap-2 sm:grid-cols-2">
            <div>
              <dt className="font-semibold">Tipo</dt>
              <dd>{result.type}</dd>
            </div>
            <div>
              <dt className="font-semibold">Estado</dt>
              <dd>{result.status}</dd>
            </div>
            <div>
              <dt className="font-semibold">Radicada</dt>
              <dd>{formatDateTime(result.receivedAt)}</dd>
            </div>
            <div>
              <dt className="font-semibold">Fecha límite</dt>
              <dd>{formatDateTime(result.dueAt)}</dd>
            </div>
          </dl>
          <p className="font-body text-body text-foreground">{result.subject}</p>

          <div>
            <h3 className="font-heading text-h3 font-bold text-foreground">Historial</h3>
            <ol className="flex flex-col gap-2">
              {result.history.map((item, index) => (
                <li key={`${item.changedAt}-${index}`} className="font-body text-body text-muted">
                  {formatDateTime(item.changedAt)}: {item.toStatus}
                </li>
              ))}
            </ol>
          </div>

          {result.response === null ? null : (
            <div>
              <h3 className="font-heading text-h3 font-bold text-foreground">Respuesta</h3>
              <p className="font-body text-body text-foreground">{result.response.body}</p>
            </div>
          )}

          {result.attachments.length === 0 ? null : (
            <div>
              <h3 className="font-heading text-h3 font-bold text-foreground">Adjuntos</h3>
              <ul className="flex flex-col gap-1">
                {result.attachments.map((attachment) => (
                  <li key={attachment.id}>
                    <a
                      href={pqrsdAttachmentUrl(result.radicado, attachment.id, code)}
                      className="font-body text-body font-semibold text-link hover:underline"
                    >
                      {attachment.originalName}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
