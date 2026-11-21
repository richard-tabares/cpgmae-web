'use client'

import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/text-field'
import { Textarea } from '@/components/ui/textarea'
import { Alert } from '@/components/ui/alert'
import { publicNormCommentResponseSchema } from '@cpgmae/contracts/mission'
import { createBrowserApi } from '@/lib/api/client'
import { csrfHeaders, getCsrfToken } from '@/lib/api/csrf'
import { toUserMessage } from '@/lib/api/errors'

function formValue(data: FormData, key: string): string {
  const value = data.get(key)
  return typeof value === 'string' ? value : ''
}

export function NormCommentForm({ parentId }: { parentId: string }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [message, setMessage] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setStatus('sending')
    setMessage(null)

    try {
      const token = await getCsrfToken()
      const api = createBrowserApi()
      await api.post(
        '/norm-comments',
        {
          parentId,
          authorName: formValue(data, 'authorName'),
          authorEmail: formValue(data, 'authorEmail'),
          body: formValue(data, 'body'),
        },
        publicNormCommentResponseSchema,
        { headers: csrfHeaders(token) },
      )
      form.reset()
      setStatus('sent')
      setMessage('Tu comentario fue recibido y será revisado antes de publicarse.')
    } catch (error) {
      setStatus('error')
      setMessage(toUserMessage(error))
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-4">
      <h2 className="font-heading text-h2 font-bold text-foreground">Enviar comentario</h2>
      <TextField name="authorName" label="Nombre" required autoComplete="name" />
      <TextField
        name="authorEmail"
        label="Correo electrónico"
        type="email"
        required
        autoComplete="email"
      />
      <Textarea name="body" label="Comentario" required minLength={1} maxLength={5000} />
      {message === null ? null : (
        <Alert variant={status === 'sent' ? 'success' : 'error'} title={message} />
      )}
      <Button type="submit" isLoading={status === 'sending'} loadingLabel="Enviando comentario">
        Enviar comentario
      </Button>
    </form>
  )
}
