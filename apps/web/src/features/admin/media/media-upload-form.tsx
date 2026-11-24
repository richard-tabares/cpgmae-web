'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  mediaResponseSchema,
  mediaUploadResponseSchema,
} from '@cpgmae/contracts/media'
import { Alert, Button, Select, TextField, useToast } from '@/components/ui'
import { FileField } from '@/components/admin/file-field'
import { adminMutate } from '@/features/admin/client'
import { toUserMessage } from '@/lib/api/errors'

const ACCEPT = 'image/jpeg,image/png,image/webp,.pdf,.docx,.xlsx'

export function MediaUploadForm() {
  const router = useRouter()
  const { toast } = useToast()
  const [file, setFile] = useState<File | null>(null)
  const [altText, setAltText] = useState('')
  const [caption, setCaption] = useState('')
  const [credit, setCredit] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'public'>('private')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [resetKey, setResetKey] = useState(0)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)
    setWarnings([])

    if (file === null) {
      setErrors({ file: 'Selecciona un archivo.' })
      return
    }

    const isImage = file.type.startsWith('image/')
    if (isImage && altText.trim().length === 0) {
      setErrors({ altText: 'El texto alternativo es obligatorio para imágenes.' })
      return
    }

    const formData = new FormData()
    formData.set('file', file)
    if (altText.trim().length > 0) formData.set('altText', altText.trim())
    if (caption.trim().length > 0) formData.set('caption', caption.trim())
    if (credit.trim().length > 0) formData.set('credit', credit.trim())

    try {
      setLoading(true)
      const uploaded = await adminMutate((api, headers) =>
        api.postForm('/admin/media', formData, mediaUploadResponseSchema, { headers }),
      )

      if (visibility === 'public') {
        await adminMutate((api, headers) =>
          api.patch(
            `/admin/media/${uploaded.data.id}`,
            { visibility: 'public' },
            mediaResponseSchema,
            { headers },
          ),
        )
      }

      toast({ title: 'Medio subido', variant: 'success' })
      setWarnings(uploaded.meta.warnings)
      setFile(null)
      setAltText('')
      setCaption('')
      setCredit('')
      setVisibility('private')
      setResetKey((value) => value + 1)
      router.refresh()
    } catch (error) {
      setFormError(toUserMessage(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className="flex flex-col gap-4 rounded-md border border-border bg-background p-4"
    >
      <h2 className="font-heading text-h3 font-bold text-foreground">Subir archivo</h2>
      <p className="font-body text-body text-muted">
        Imágenes JPG, PNG o WebP (máx. 10 MB) y documentos PDF, DOCX o XLSX (máx. 20 MB).
      </p>
      {formError === null ? null : <Alert variant="error" title={formError} />}
      {warnings.includes('duplicate_checksum') ? (
        <Alert variant="warning" title="Archivo duplicado">
          Ya existe un archivo con el mismo contenido. Puedes reutilizar el existente.
        </Alert>
      ) : null}
      <FileField
        key={resetKey}
        name="file"
        label="Archivo"
        accept={ACCEPT}
        required
        error={errors.file}
        onSelect={setFile}
        disabled={loading}
      />
      <div className="grid gap-4 md:grid-cols-3">
        <TextField
          name="altText"
          label="Texto alternativo"
          description="Obligatorio para imágenes."
          value={altText}
          onChange={(event) => setAltText(event.target.value)}
          error={errors.altText}
          disabled={loading}
        />
        <TextField
          name="caption"
          label="Pie de foto"
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          disabled={loading}
        />
        <TextField
          name="credit"
          label="Crédito"
          value={credit}
          onChange={(event) => setCredit(event.target.value)}
          disabled={loading}
        />
      </div>
      <Select
        name="visibility"
        label="Visibilidad inicial"
        value={visibility}
        onChange={(event) => setVisibility(event.target.value as 'private' | 'public')}
        disabled={loading}
      >
        <option value="private">Privado</option>
        <option value="public">Público</option>
      </Select>
      <Button type="submit" isLoading={loading} loadingLabel="Subiendo">
        Subir archivo
      </Button>
    </form>
  )
}
