'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, Download } from 'lucide-react'
import {
  contractDocumentResponseSchema,
  createContractDocumentSchema,
  type ContractDetail,
  type ContractDocument,
} from '@cpgmae/contracts/mission'
import { mediaUploadResponseSchema } from '@cpgmae/contracts/media'
import { z } from 'zod'
import { Alert, Button, ConfirmDialog, TextField, useToast } from '@/components/ui'
import { FileField } from '@/components/admin/file-field'
import { IconActionButton, IconActionLink } from '@/components/admin/icon-action'
import { adminMutate, adminMutateVoid } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

const ACCEPT = '.pdf,.docx,.xlsx'
const DUMMY_MEDIA_ID = '00000000-0000-4000-8000-000000000000'

function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`
  return `${(value / (1024 * 1024)).toFixed(1)} MB`
}

export function ContractDocumentsManager({
  contract,
  canWrite,
}: {
  contract: ContractDetail
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [documentType, setDocumentType] = useState('')
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [resetKey, setResetKey] = useState(0)
  const [removing, setRemoving] = useState<ContractDocument | null>(null)
  const [working, setWorking] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (file === null) {
      setErrors({ file: 'Selecciona el archivo del documento.' })
      return
    }

    const parsed = createContractDocumentSchema.safeParse({
      mediaId: DUMMY_MEDIA_ID,
      documentType: documentType.trim(),
      title: title.trim(),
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
          `/admin/contracts/${contract.id}/documents`,
          {
            mediaId: uploaded.data.id,
            documentType: documentType.trim(),
            title: title.trim(),
          },
          contractDocumentResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Documento asociado', variant: 'success' })
      setDocumentType('')
      setTitle('')
      setFile(null)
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

  async function handleRemove() {
    if (removing === null) return
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(
          `/admin/contracts/${contract.id}/documents/${removing.id}`,
          z.unknown(),
          { headers },
        ),
      )
      toast({ title: 'Documento retirado', variant: 'success' })
      setRemoving(null)
      router.refresh()
    } catch (error) {
      toast({
        title: 'No se pudo retirar',
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-heading text-h3 font-bold text-foreground">Documentos contractuales</h2>

      {contract.documents.length === 0 ? (
        <p className="font-body text-body text-muted">
          Este contrato no tiene documentos asociados.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {contract.documents.map((document) => (
            <li
              key={document.id}
              className="flex flex-col gap-2 rounded-md border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex flex-col">
                <span className="font-body text-body font-semibold text-foreground">
                  {document.title}
                </span>
                <span className="font-body text-body text-muted">
                  {document.documentType || 'Documento'} · {document.mediaOriginalName} ·{' '}
                  {formatBytes(document.mediaSizeBytes)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <IconActionLink
                  href={`/api/v1/media/${document.mediaId}`}
                  icon={Download}
                  label="Descargar"
                  native
                />
                {canWrite ? (
                  <IconActionButton
                    icon={Archive}
                    label="Retirar"
                    variant="danger"
                    onClick={() => setRemoving(document)}
                  />
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      {canWrite ? (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="flex flex-col gap-4 rounded-md border border-border bg-background p-4"
        >
          <h3 className="font-heading text-h3 font-bold text-foreground">Asociar documento</h3>
          {formError === null ? null : <Alert variant="error" title={formError} />}
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="documentType"
              label="Tipo de documento"
              description="Ej.: contrato, adición, acta."
              required
              value={documentType}
              onChange={(event) => setDocumentType(event.target.value)}
              error={errors.documentType}
              disabled={loading}
            />
            <TextField
              name="title"
              label="Título"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              error={errors.title}
              disabled={loading}
            />
          </div>
          <FileField
            key={resetKey}
            name="file"
            label="Archivo"
            accept={ACCEPT}
            description="PDF, DOCX o XLSX. Máximo 20 MB."
            required
            error={errors.file}
            onSelect={setFile}
            disabled={loading}
          />
          <Button type="submit" isLoading={loading} loadingLabel="Asociando">
            Asociar documento
          </Button>
        </form>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para asociar o retirar documentos.
        </Alert>
      )}

      <ConfirmDialog
        open={removing !== null}
        title="Retirar documento"
        description="El documento dejará de aparecer en el detalle del contrato. El archivo permanece en Medios."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleRemove()}
        onCancel={() => setRemoving(null)}
      />
    </div>
  )
}
