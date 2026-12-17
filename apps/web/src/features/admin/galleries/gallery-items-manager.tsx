'use client'

import { useState, type FormEvent } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react'
import { z } from 'zod'
import {
  createGalleryItemSchema,
  galleryItemResponseSchema,
  updateGalleryItemSchema,
  type Gallery,
  type GalleryItem,
} from '@cpgmae/contracts/content'
import {
  Alert,
  Button,
  ConfirmDialog,
  Dialog,
  TextField,
  useToast,
} from '@/components/ui'
import { IconActionButton } from '@/components/admin/icon-action'
import { MediaPicker } from '@/components/admin/media-picker'
import { adminMutate, adminMutateVoid } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

export function GalleryItemsManager({
  gallery,
  canWrite,
}: {
  gallery: Gallery
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [mediaId, setMediaId] = useState<string | null>(null)
  const [altText, setAltText] = useState('')
  const [caption, setCaption] = useState('')
  const [credit, setCredit] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [working, setWorking] = useState(false)
  const [editing, setEditing] = useState<GalleryItem | null>(null)
  const [editAlt, setEditAlt] = useState('')
  const [editCaption, setEditCaption] = useState('')
  const [editCredit, setEditCredit] = useState('')
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [deleting, setDeleting] = useState<GalleryItem | null>(null)

  const items = [...gallery.items].sort((a, b) => a.position - b.position)

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (mediaId === null) {
      setErrors({ mediaId: 'Selecciona una imagen.' })
      return
    }

    const payload = {
      mediaId,
      altText: altText.trim(),
      ...(caption.trim().length === 0 ? {} : { caption: caption.trim() }),
      ...(credit.trim().length === 0 ? {} : { credit: credit.trim() }),
    }
    const parsed = createGalleryItemSchema.safeParse(payload)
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
        api.post(`/admin/galleries/${gallery.id}/items`, parsed.data, galleryItemResponseSchema, {
          headers,
        }),
      )
      toast({ title: 'Imagen agregada', variant: 'success' })
      setMediaId(null)
      setAltText('')
      setCaption('')
      setCredit('')
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      else setFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setWorking(false)
    }
  }

  function openEdit(item: GalleryItem) {
    setEditing(item)
    setEditErrors({})
    setEditAlt(item.altText)
    setEditCaption(item.caption ?? '')
    setEditCredit(item.credit ?? '')
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (editing === null) return
    setEditErrors({})

    const payload = {
      altText: editAlt.trim(),
      caption: editCaption.trim().length === 0 ? null : editCaption.trim(),
      credit: editCredit.trim().length === 0 ? null : editCredit.trim(),
    }
    const parsed = updateGalleryItemSchema.safeParse(payload)
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === 'string') next[key] = issue.message
      }
      setEditErrors(next)
      return
    }

    try {
      setWorking(true)
      await adminMutate((api, headers) =>
        api.patch(
          `/admin/galleries/${gallery.id}/items/${editing.id}`,
          parsed.data,
          galleryItemResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Imagen actualizada', variant: 'success' })
      setEditing(null)
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setEditErrors(fieldErrors)
      else toast({ title: 'No se pudo actualizar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  async function handleMove(item: GalleryItem, direction: 'up' | 'down') {
    const index = items.findIndex((entry) => entry.id === item.id)
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (index < 0 || targetIndex < 0 || targetIndex >= items.length) return
    const reordered = [...items]
    const [moved] = reordered.splice(index, 1)
    if (moved === undefined) return
    reordered.splice(targetIndex, 0, moved)

    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.put(
          `/admin/galleries/${gallery.id}/items/order`,
          { items: reordered.map((entry, position) => ({ id: entry.id, position })) },
          z.unknown(),
          { headers },
        ),
      )
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo reordenar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  async function handleDelete() {
    if (deleting === null) return
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/galleries/${gallery.id}/items/${deleting.id}`, z.unknown(), {
          headers,
        }),
      )
      toast({ title: 'Imagen eliminada', variant: 'success' })
      setDeleting(null)
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo eliminar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {canWrite ? (
        <form
          onSubmit={(event) => void handleAdd(event)}
          noValidate
          className="flex flex-col gap-4 rounded-md border border-border bg-background p-4"
        >
          <h2 className="font-heading text-h3 font-bold text-foreground">Agregar imagen</h2>
          {formError === null ? null : <Alert variant="error" title={formError} />}
          <MediaPicker
            value={mediaId}
            onChange={setMediaId}
            label="Imagen de la galería"
          />
          {errors.mediaId === undefined ? null : (
            <Alert variant="error" title={errors.mediaId} />
          )}
          <div className="grid gap-4 md:grid-cols-3">
            <TextField
              name="altText"
              label="Texto alternativo"
              required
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
          </div>
          <Button type="submit" isLoading={working} loadingLabel="Agregando">
            Agregar imagen
          </Button>
        </form>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar las imágenes de la galería.
        </Alert>
      )}

      {items.length === 0 ? (
        <p className="font-body text-body text-muted">Esta galería no tiene imágenes.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="flex flex-col gap-3 rounded-md border border-border bg-background p-3"
            >
              <div className="relative aspect-video overflow-hidden rounded-sm bg-surface">
                <Image
                  src={`/api/v1/media/${item.mediaId}/thumbnail/320`}
                  alt={item.altText}
                  width={320}
                  height={180}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-body text-body text-foreground">{item.altText}</span>
                {item.caption === null ? null : (
                  <span className="font-body text-body text-muted">{item.caption}</span>
                )}
                {item.credit === null ? null : (
                  <span className="font-body text-body text-muted">Crédito: {item.credit}</span>
                )}
              </div>
              {canWrite ? (
                <div className="flex flex-wrap gap-2">
                  <IconActionButton
                    icon={Pencil}
                    label="Editar"
                    variant="tertiary"
                    onClick={() => openEdit(item)}
                  />
                  <IconActionButton
                    icon={ArrowUp}
                    label="Subir"
                    variant="tertiary"
                    onClick={() => void handleMove(item, 'up')}
                    disabled={index === 0 || working}
                  />
                  <IconActionButton
                    icon={ArrowDown}
                    label="Bajar"
                    variant="tertiary"
                    onClick={() => void handleMove(item, 'down')}
                    disabled={index === items.length - 1 || working}
                  />
                  <IconActionButton
                    icon={Trash2}
                    label="Eliminar"
                    variant="danger"
                    onClick={() => setDeleting(item)}
                  />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Editar imagen"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={working}>
              Cancelar
            </Button>
            <Button type="submit" form={`gallery-item-edit-${gallery.id}`} isLoading={working}>
              Guardar
            </Button>
          </>
        }
      >
        <form
          id={`gallery-item-edit-${gallery.id}`}
          onSubmit={(event) => void handleUpdate(event)}
          noValidate
          className="flex flex-col gap-4"
        >
          <TextField
            name="edit-altText"
            label="Texto alternativo"
            required
            value={editAlt}
            onChange={(event) => setEditAlt(event.target.value)}
            error={editErrors.altText}
          />
          <TextField
            name="edit-caption"
            label="Pie de foto"
            value={editCaption}
            onChange={(event) => setEditCaption(event.target.value)}
            error={editErrors.caption}
          />
          <TextField
            name="edit-credit"
            label="Crédito"
            value={editCredit}
            onChange={(event) => setEditCredit(event.target.value)}
            error={editErrors.credit}
          />
        </form>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title="Eliminar imagen"
        description="La imagen se quitará de la galería. El medio original se conserva en la biblioteca."
        confirmLabel="Eliminar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
