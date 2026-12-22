'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ArrowDown, ArrowUp, Check, Plus, X } from 'lucide-react'
import { mediaListResponseSchema, type Media } from '@cpgmae/contracts/media'
import { Alert, Button, Dialog, LoadingState, TextField, VisuallyHidden } from '@/components/ui'
import { IconActionButton } from '@/components/admin/icon-action'
import { createBrowserApi } from '@/lib/api/client'
import { toUserMessage } from '@/lib/api/errors'
import { thumbnailUrl } from '@/lib/media'

const MAX_IMAGES = 50

export type NewsImageSelection = {
  mediaId: string
  originalName: string
  altText: string
  caption: string | null
}

function toSelection(media: Media): NewsImageSelection {
  return {
    mediaId: media.id,
    originalName: media.originalName,
    altText: media.altText ?? '',
    caption: media.caption,
  }
}

export function NewsImagesField({
  value,
  onChange,
  error,
  disabled = false,
}: {
  value: NewsImageSelection[]
  onChange: (value: NewsImageSelection[]) => void
  error?: string
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<Media[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [announcement, setAnnouncement] = useState('')

  const selectedIds = new Set(value.map((image) => image.mediaId))
  const atLimit = value.length >= MAX_IMAGES

  async function load(search: string) {
    const api = createBrowserApi()
    setLoading(true)
    setLoadError(null)
    try {
      const response = await api.get('/admin/media', mediaListResponseSchema, {
        query: {
          kind: 'image',
          visibility: 'public',
          pageSize: 24,
          q: search.trim() || undefined,
        },
      })
      setItems(response?.data ?? [])
    } catch (loadFailure) {
      setLoadError(toUserMessage(loadFailure))
    } finally {
      setLoading(false)
    }
  }

  function openPicker() {
    setOpen(true)
    setQuery('')
    void load('')
  }

  function addImage(media: Media) {
    if (atLimit || selectedIds.has(media.id)) return
    onChange([...value, toSelection(media)])
    setAnnouncement(`Imagen ${media.originalName} agregada a la noticia.`)
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= value.length) return
    const next = [...value]
    const [image] = next.splice(index, 1)
    if (image === undefined) return
    next.splice(target, 0, image)
    onChange(next)
    setAnnouncement(`Imagen movida a la posición ${target + 1} de ${next.length}.`)
  }

  function remove(index: number) {
    const image = value[index]
    const next = value.filter((_item, current) => current !== index)
    onChange(next)
    if (image !== undefined) {
      setAnnouncement(`Imagen ${image.originalName} retirada de la noticia.`)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="font-heading text-h3 font-bold text-foreground">Imágenes de la noticia</h3>
          <p className="font-body text-body text-muted">
            Opcional. Hasta {MAX_IMAGES} imágenes públicas de Medios. Se muestran debajo del
            contenido de la noticia, antes de los documentos adjuntos. El texto alternativo y el
            pie de foto se editan en Medios.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={openPicker}
          disabled={disabled || atLimit}
          aria-label="Agregar imagen a la noticia"
        >
          Agregar imagen
        </Button>
      </div>

      {error === undefined ? null : <Alert variant="error" title={error} />}

      {value.length === 0 ? (
        <p className="font-body text-body text-muted">Sin imágenes en la noticia.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {value.map((image, index) => (
            <li
              key={image.mediaId}
              className="flex flex-col gap-3 rounded-md border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-sm bg-surface">
                  <Image
                    src={thumbnailUrl(image.mediaId, 320)}
                    alt={image.altText || image.originalName}
                    width={320}
                    height={180}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="break-words font-body text-body font-semibold text-foreground">
                    {image.originalName}
                  </p>
                  <p className="break-words font-body text-body text-muted">
                    {image.altText.length > 0
                      ? `Texto alternativo: ${image.altText}`
                      : 'Sin texto alternativo en Medios.'}
                  </p>
                  {image.caption === null || image.caption.length === 0 ? null : (
                    <p className="break-words font-body text-body text-muted">
                      Pie de foto: {image.caption}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <IconActionButton
                  icon={ArrowUp}
                  label="Subir"
                  variant="tertiary"
                  onClick={() => move(index, -1)}
                  disabled={disabled || index === 0}
                />
                <IconActionButton
                  icon={ArrowDown}
                  label="Bajar"
                  variant="tertiary"
                  onClick={() => move(index, 1)}
                  disabled={disabled || index === value.length - 1}
                />
                <IconActionButton
                  icon={X}
                  label="Quitar"
                  variant="danger"
                  onClick={() => remove(index)}
                  disabled={disabled}
                />
              </div>
            </li>
          ))}
        </ol>
      )}

      <VisuallyHidden>
        <p role="status" aria-live="polite">
          {announcement}
        </p>
      </VisuallyHidden>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Biblioteca de medios"
        description="Solo se muestran imágenes públicas. Carga o publica imágenes desde Medios."
        size="lg"
        footer={
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cerrar
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <TextField
                name="imageQuery"
                type="search"
                label="Buscar por nombre"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                disabled={loading}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void load(query)
                  }
                }}
              />
            </div>
            <Button type="button" onClick={() => void load(query)} isLoading={loading}>
              Buscar
            </Button>
          </div>
          {atLimit ? (
            <Alert variant="warning" title="Alcanzaste el máximo de 50 imágenes por noticia." />
          ) : null}
          {loadError === null ? null : (
            <Alert
              variant="error"
              title={loadError}
              action={
                <Button variant="secondary" onClick={() => void load(query)}>
                  Reintentar
                </Button>
              }
            />
          )}
          {loading ? <LoadingState label="Cargando imágenes" /> : null}
          {!loading && loadError === null && items.length === 0 ? (
            <p className="font-body text-body text-muted">
              {query.trim().length === 0
                ? 'No hay imágenes públicas disponibles en Medios. Cárgalas o publícalas en Medios.'
                : 'No se encontraron imágenes para la búsqueda.'}
            </p>
          ) : null}
          {!loading && items.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {items.map((media) => {
                const selected = selectedIds.has(media.id)
                return (
                  <li
                    key={media.id}
                    className="flex flex-col gap-2 rounded-md border border-border p-3"
                  >
                    <div className="relative aspect-video overflow-hidden rounded-sm bg-surface">
                      <Image
                        src={thumbnailUrl(media.id, 320)}
                        alt={media.altText ?? media.originalName}
                        width={320}
                        height={180}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="line-clamp-2 font-body text-body font-semibold text-foreground">
                      {media.originalName}
                    </p>
                    <p className="line-clamp-2 font-body text-body text-muted">
                      {media.altText ?? 'Sin texto alternativo'}
                    </p>
                    <div className="flex justify-end">
                      <IconActionButton
                        icon={selected ? Check : Plus}
                        label={selected ? 'Agregada' : 'Agregar'}
                        variant={selected ? 'secondary' : 'primary'}
                        onClick={() => addImage(media)}
                        disabled={selected || atLimit || disabled}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </div>
      </Dialog>
    </div>
  )
}
