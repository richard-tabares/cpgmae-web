'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArchiveRestore, Download, Pencil, Trash2 } from 'lucide-react'
import { z } from 'zod'
import { mediaResponseSchema, updateMediaSchema, type Media } from '@cpgmae/contracts/media'
import {
  Alert,
  Button,
  Checkbox,
  ConfirmDialog,
  Dialog,
  Select,
  Textarea,
  TextField,
  useToast,
} from '@/components/ui'
import { IconActionButton, IconActionLink } from '@/components/admin/icon-action'
import { adminMutate, adminMutateVoid } from '@/features/admin/client'
import { PermanentDeleteAction } from '@/features/admin/permanent-delete-action'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

export function MediaRowActions({
  media,
  canWrite,
  canPurge = false,
}: {
  media: Media
  canWrite: boolean
  canPurge?: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [working, setWorking] = useState(false)
  const [altText, setAltText] = useState(media.altText ?? '')
  const [caption, setCaption] = useState(media.caption ?? '')
  const [credit, setCredit] = useState(media.credit ?? '')
  const [visibility, setVisibility] = useState<'private' | 'public'>(media.visibility)
  const [title, setTitle] = useState(media.title ?? '')
  const [description, setDescription] = useState(media.description ?? '')
  const [documentType, setDocumentType] = useState(media.documentType ?? '')
  const [publicationDate, setPublicationDate] = useState(media.publicationDate ?? '')
  const [source, setSource] = useState(media.source ?? '')
  const [author, setAuthor] = useState(media.author ?? '')
  const [accessibilityChecked, setAccessibilityChecked] = useState(media.accessibilityChecked)
  const [accessibilityNotes, setAccessibilityNotes] = useState(media.accessibilityNotes ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  function openEdit() {
    setAltText(media.altText ?? '')
    setCaption(media.caption ?? '')
    setCredit(media.credit ?? '')
    setVisibility(media.visibility)
    setTitle(media.title ?? '')
    setDescription(media.description ?? '')
    setDocumentType(media.documentType ?? '')
    setPublicationDate(media.publicationDate ?? '')
    setSource(media.source ?? '')
    setAuthor(media.author ?? '')
    setAccessibilityChecked(media.accessibilityChecked)
    setAccessibilityNotes(media.accessibilityNotes ?? '')
    setErrors({})
    setFormError(null)
    setEditing(true)
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (visibility === 'public' && media.kind === 'image' && altText.trim().length === 0) {
      setErrors({ altText: 'El texto alternativo es obligatorio para imágenes públicas.' })
      return
    }

    if (media.kind === 'document' && visibility === 'public') {
      const next: Record<string, string> = {}
      if (title.trim().length === 0) next.title = 'El título es obligatorio.'
      if (description.trim().length === 0) next.description = 'La descripción es obligatoria.'
      if (documentType.trim().length === 0) {
        next.documentType = 'El tipo de documento es obligatorio.'
      }
      if (publicationDate.trim().length === 0) {
        next.publicationDate = 'La fecha de publicación es obligatoria.'
      }
      if (!accessibilityChecked) {
        next.accessibilityChecked =
          'Confirma la revisión de accesibilidad para publicar el documento.'
      }
      if (Object.keys(next).length > 0) {
        setErrors(next)
        return
      }
    }

    const payload = {
      altText: altText.trim().length === 0 ? null : altText.trim(),
      caption: caption.trim().length === 0 ? null : caption.trim(),
      credit: credit.trim().length === 0 ? null : credit.trim(),
      visibility,
      ...(media.kind === 'document'
        ? {
            ...(title.trim().length === 0 ? {} : { title: title.trim() }),
            ...(description.trim().length === 0 ? {} : { description: description.trim() }),
            ...(documentType.trim().length === 0 ? {} : { documentType: documentType.trim() }),
            ...(publicationDate.trim().length === 0 ? {} : { publicationDate }),
            source: source.trim().length === 0 ? null : source.trim(),
            author: author.trim().length === 0 ? null : author.trim(),
            accessibilityChecked,
            accessibilityNotes:
              accessibilityNotes.trim().length === 0 ? null : accessibilityNotes.trim(),
          }
        : {}),
    }
    const parsed = updateMediaSchema.safeParse(payload)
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
      setWorking(true)
      await adminMutate((api, headers) =>
        api.patch(`/admin/media/${media.id}`, parsed.data, mediaResponseSchema, { headers }),
      )
      toast({ title: 'Medio actualizado', variant: 'success' })
      setEditing(false)
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      else setFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setWorking(false)
    }
  }

  async function handleDelete() {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/media/${media.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Medio eliminado', variant: 'success' })
      setConfirming(false)
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo eliminar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  async function handleRestore() {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.post(`/admin/media/${media.id}/restore`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Medio restaurado', variant: 'success' })
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo restaurar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <IconActionLink
        href={`/api/v1/admin/media/${media.id}/download`}
        icon={Download}
        label="Descargar"
        native
      />
      {canWrite ? (
        <>
          <IconActionButton icon={Pencil} label="Editar" variant="tertiary" onClick={openEdit} />
          {media.deletedAt === null ? (
            <IconActionButton
              icon={Trash2}
              label="Eliminar"
              variant="danger"
              onClick={() => setConfirming(true)}
            />
          ) : (
            <IconActionButton
              icon={ArchiveRestore}
              label="Restaurar"
              variant="secondary"
              onClick={() => void handleRestore()}
              isLoading={working}
            />
          )}
        </>
      ) : null}

      <Dialog
        open={editing}
        onClose={() => setEditing(false)}
        title="Editar medio"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(false)} disabled={working}>
              Cancelar
            </Button>
            <Button type="submit" form={`media-edit-${media.id}`} isLoading={working}>
              Guardar
            </Button>
          </>
        }
      >
        <form
          id={`media-edit-${media.id}`}
          onSubmit={(event) => void handleSave(event)}
          noValidate
          className="flex flex-col gap-4"
        >
          {formError === null ? null : <Alert variant="error" title={formError} />}
          <p className="font-body text-body text-muted">{media.originalName}</p>
          <TextField
            name="altText"
            label="Texto alternativo"
            value={altText}
            onChange={(event) => setAltText(event.target.value)}
            error={errors.altText}
          />
          <TextField
            name="caption"
            label="Pie de foto"
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            error={errors.caption}
          />
          <TextField
            name="credit"
            label="Crédito"
            value={credit}
            onChange={(event) => setCredit(event.target.value)}
            error={errors.credit}
          />
          {media.kind === 'document' ? (
            <>
              <TextField
                name="title"
                label="Título"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                error={errors.title}
              />
              <Textarea
                name="description"
                label="Descripción"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                error={errors.description}
              />
              <TextField
                name="documentType"
                label="Tipo de documento"
                value={documentType}
                onChange={(event) => setDocumentType(event.target.value)}
                error={errors.documentType}
              />
              <TextField
                name="publicationDate"
                type="date"
                label="Fecha de publicación"
                value={publicationDate}
                onChange={(event) => setPublicationDate(event.target.value)}
                error={errors.publicationDate}
              />
              <TextField
                name="source"
                label="Fuente"
                value={source}
                onChange={(event) => setSource(event.target.value)}
                error={errors.source}
              />
              <TextField
                name="author"
                label="Autor"
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                error={errors.author}
              />
              <Checkbox
                name="accessibilityChecked"
                label="Revisé la accesibilidad del documento"
                checked={accessibilityChecked}
                onChange={(event) => setAccessibilityChecked(event.target.checked)}
                error={errors.accessibilityChecked}
              />
              <TextField
                name="accessibilityNotes"
                label="Notas de accesibilidad"
                value={accessibilityNotes}
                onChange={(event) => setAccessibilityNotes(event.target.value)}
                error={errors.accessibilityNotes}
              />
            </>
          ) : null}
          <Select
            name="visibility"
            label="Visibilidad"
            value={visibility}
            onChange={(event) => setVisibility(event.target.value as 'private' | 'public')}
          >
            <option value="private">Privado</option>
            <option value="public">Público</option>
          </Select>
        </form>
      </Dialog>

      {canWrite ? (
        <PermanentDeleteAction
          path={`/admin/media/${media.id}/permanent`}
          resourceLabel="medio"
          confirmText={media.originalName}
          consequences="Se eliminarán el archivo original y todas sus miniaturas. No se permite si el medio está en uso."
          deleted={media.deletedAt !== null}
          canPurge={canPurge}
        />
      ) : null}
      <ConfirmDialog
        open={confirming}
        title="Eliminar medio"
        description="El medio se marcará como eliminado. No se puede eliminar si está asociado a un documento."
        confirmLabel="Eliminar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}
