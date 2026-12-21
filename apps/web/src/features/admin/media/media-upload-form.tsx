'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  mediaResponseSchema,
  mediaUploadResponseSchema,
} from '@cpgmae/contracts/media'
import { Alert, Button, Checkbox, Select, Textarea, TextField, useToast } from '@/components/ui'
import { FileField } from '@/components/admin/file-field'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

const ACCEPT = 'image/jpeg,image/png,image/webp,.pdf,.docx,.xlsx'

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function MediaUploadForm() {
  const router = useRouter()
  const { toast } = useToast()
  const [file, setFile] = useState<File | null>(null)
  const [altText, setAltText] = useState('')
  const [caption, setCaption] = useState('')
  const [credit, setCredit] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [documentType, setDocumentType] = useState('')
  const [publicationDate, setPublicationDate] = useState(today())
  const [source, setSource] = useState('')
  const [author, setAuthor] = useState('')
  const [accessibilityChecked, setAccessibilityChecked] = useState(false)
  const [accessibilityNotes, setAccessibilityNotes] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'public'>('private')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [resetKey, setResetKey] = useState(0)

  const isDocument = file !== null && !file.type.startsWith('image/')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)
    setWarnings([])

    if (file === null) {
      setErrors({ file: 'Selecciona un archivo.' })
      return
    }

    const image = file.type.startsWith('image/')
    if (image && altText.trim().length === 0) {
      setErrors({ altText: 'El texto alternativo es obligatorio para imágenes.' })
      return
    }

    if (!image) {
      const next: Record<string, string> = {}
      if (title.trim().length === 0) next.title = 'El título es obligatorio.'
      if (description.trim().length === 0) next.description = 'La descripción es obligatoria.'
      if (documentType.trim().length === 0) next.documentType = 'El tipo de documento es obligatorio.'
      if (publicationDate.trim().length === 0) next.publicationDate = 'La fecha es obligatoria.'
      if (visibility === 'public' && !accessibilityChecked) {
        next.accessibilityChecked =
          'Confirma la revisión de accesibilidad para publicar el documento.'
      }
      if (Object.keys(next).length > 0) {
        setErrors(next)
        return
      }
    }

    const formData = new FormData()
    formData.set('file', file)
    if (altText.trim().length > 0) formData.set('altText', altText.trim())
    if (caption.trim().length > 0) formData.set('caption', caption.trim())
    if (credit.trim().length > 0) formData.set('credit', credit.trim())
    if (!image) {
      formData.set('title', title.trim())
      formData.set('description', description.trim())
      formData.set('documentType', documentType.trim())
      formData.set('publicationDate', publicationDate)
      if (source.trim().length > 0) formData.set('source', source.trim())
      if (author.trim().length > 0) formData.set('author', author.trim())
      formData.set('accessibilityChecked', accessibilityChecked ? 'true' : 'false')
      if (accessibilityNotes.trim().length > 0) {
        formData.set('accessibilityNotes', accessibilityNotes.trim())
      }
    }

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
      setTitle('')
      setDescription('')
      setDocumentType('')
      setPublicationDate(today())
      setSource('')
      setAuthor('')
      setAccessibilityChecked(false)
      setAccessibilityNotes('')
      setVisibility('private')
      setResetKey((value) => value + 1)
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

      {isDocument ? (
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="title"
              label="Título"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              error={errors.title}
              disabled={loading}
            />
            <TextField
              name="documentType"
              label="Tipo de documento"
              description="Ej.: informe, acuerdo, resolución."
              required
              value={documentType}
              onChange={(event) => setDocumentType(event.target.value)}
              error={errors.documentType}
              disabled={loading}
            />
            <TextField
              name="publicationDate"
              type="date"
              label="Fecha de publicación"
              required
              value={publicationDate}
              onChange={(event) => setPublicationDate(event.target.value)}
              error={errors.publicationDate}
              disabled={loading}
            />
            <TextField
              name="source"
              label="Fuente"
              value={source}
              onChange={(event) => setSource(event.target.value)}
              error={errors.source}
              disabled={loading}
            />
            <TextField
              name="author"
              label="Autor"
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              error={errors.author}
              disabled={loading}
            />
          </div>
          <Textarea
            name="description"
            label="Descripción"
            required
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            error={errors.description}
            disabled={loading}
          />
          <fieldset className="flex flex-col gap-3 rounded-md border border-border p-4">
            <legend className="px-2 font-body text-body font-semibold text-foreground">
              Accesibilidad
            </legend>
            <Checkbox
              name="accessibilityChecked"
              label="Revisé la accesibilidad del documento"
              description="Obligatorio para publicar documentos accesibles."
              checked={accessibilityChecked}
              onChange={(event) => setAccessibilityChecked(event.target.checked)}
              error={errors.accessibilityChecked}
              disabled={loading}
            />
            <TextField
              name="accessibilityNotes"
              label="Notas de accesibilidad"
              value={accessibilityNotes}
              onChange={(event) => setAccessibilityNotes(event.target.value)}
              error={errors.accessibilityNotes}
              disabled={loading}
            />
          </fieldset>
        </div>
      ) : (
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
      )}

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
