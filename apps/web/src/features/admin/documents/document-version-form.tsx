'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  documentVersionResponseSchema,
  createDocumentVersionSchema,
} from '@cpgmae/contracts/content'
import { mediaUploadResponseSchema } from '@cpgmae/contracts/media'
import { Alert, Button, Checkbox, TextField, useToast } from '@/components/ui'
import { FileField } from '@/components/admin/file-field'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

const ACCEPT = '.pdf,.docx,.xlsx'

export function DocumentVersionForm({ documentId }: { documentId: string }) {
  const router = useRouter()
  const { toast } = useToast()
  const [file, setFile] = useState<File | null>(null)
  const [notes, setNotes] = useState('')
  const [accessibilityChecked, setAccessibilityChecked] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [resetKey, setResetKey] = useState(0)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (file === null) {
      setErrors({ file: 'Selecciona el archivo de la nueva versión.' })
      return
    }
    if (!accessibilityChecked) {
      setErrors({ accessibilityChecked: 'Debes confirmar la revisión de accesibilidad.' })
      return
    }

    const parsed = createDocumentVersionSchema.safeParse({
      mediaId: '00000000-0000-4000-8000-000000000000',
      accessibilityChecked,
      ...(notes.trim().length === 0 ? {} : { notes: notes.trim() }),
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
      const formData = new FormData()
      formData.set('file', file)
      const uploaded = await adminMutate((api, headers) =>
        api.postForm('/admin/media', formData, mediaUploadResponseSchema, { headers }),
      )

      await adminMutate((api, headers) =>
        api.post(
          `/admin/documents/${documentId}/versions`,
          {
            mediaId: uploaded.data.id,
            accessibilityChecked,
            ...(notes.trim().length === 0 ? {} : { notes: notes.trim() }),
          },
          documentVersionResponseSchema,
          { headers },
        ),
      )

      toast({ title: 'Versión agregada', variant: 'success' })
      setFile(null)
      setNotes('')
      setAccessibilityChecked(false)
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
      <h3 className="font-heading text-h3 font-bold text-foreground">Agregar versión</h3>
      {formError === null ? null : <Alert variant="error" title={formError} />}
      <FileField
        key={resetKey}
        name="file"
        label="Nuevo archivo"
        accept={ACCEPT}
        required
        error={errors.file}
        onSelect={setFile}
        disabled={loading}
      />
      <TextField
        name="notes"
        label="Notas de la versión"
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        error={errors.notes}
        disabled={loading}
      />
      <Checkbox
        name="accessibilityChecked"
        label="Revisé la accesibilidad de la nueva versión"
        checked={accessibilityChecked}
        onChange={(event) => setAccessibilityChecked(event.target.checked)}
        error={errors.accessibilityChecked}
      />
      <Button type="submit" isLoading={loading} loadingLabel="Subiendo">
        Agregar versión
      </Button>
    </form>
  )
}
