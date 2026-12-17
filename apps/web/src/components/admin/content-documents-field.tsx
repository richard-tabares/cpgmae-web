'use client'

import { useState } from 'react'
import type { ContentDocument } from '@cpgmae/contracts/content'
import { mediaListResponseSchema, type Media } from '@cpgmae/contracts/media'
import { Alert, Button, Dialog, LoadingState, TextField, VisuallyHidden } from '@/components/ui'
import { createBrowserApi } from '@/lib/api/client'
import { toUserMessage } from '@/lib/api/errors'
import { formatFileSize } from '@/lib/format'

const MAX_DOCUMENTS = 20

function toContentDocument(media: Media): ContentDocument {
  return {
    mediaId: media.id,
    title: media.originalName,
    originalName: media.originalName,
    mimeType: media.mimeType,
    extension: media.extension,
    sizeBytes: media.sizeBytes,
  }
}

export function ContentDocumentsField({
  value,
  onChange,
  error,
  disabled = false,
}: {
  value: ContentDocument[]
  onChange: (value: ContentDocument[]) => void
  error?: string
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<Media[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [announcement, setAnnouncement] = useState('')

  const selectedIds = new Set(value.map((document) => document.mediaId))
  const atLimit = value.length >= MAX_DOCUMENTS

  async function load(search: string) {
    const api = createBrowserApi()
    setLoading(true)
    setLoadError(null)
    try {
      const response = await api.get('/admin/media', mediaListResponseSchema, {
        query: {
          kind: 'document',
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

  function addDocument(media: Media) {
    if (atLimit || selectedIds.has(media.id)) return
    onChange([...value, toContentDocument(media)])
    setOpen(false)
  }

  function updateTitle(index: number, title: string) {
    onChange(
      value.map((document, current) => (current === index ? { ...document, title } : document)),
    )
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= value.length) return
    const next = [...value]
    const [document] = next.splice(index, 1)
    if (document === undefined) return
    next.splice(target, 0, document)
    onChange(next)
    setAnnouncement(`Documento movido a la posición ${target + 1} de ${next.length}.`)
  }

  function remove(index: number) {
    const document = value[index]
    const next = value.filter((_item, current) => current !== index)
    onChange(next)
    if (document !== undefined) {
      setAnnouncement(`Documento ${document.title} retirado de la lista.`)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="font-heading text-h3 font-bold text-foreground">Documentos adjuntos</h3>
          <p className="font-body text-body text-muted">
            Opcional. Hasta {MAX_DOCUMENTS} documentos públicos de Medios. El orden se conserva en
            el sitio público.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={openPicker}
          disabled={disabled || atLimit}
          aria-label="Agregar documento"
        >
          Agregar documento
        </Button>
      </div>

      {error === undefined ? null : <Alert variant="error" title={error} />}

      {value.length === 0 ? (
        <p className="font-body text-body text-muted">Sin documentos adjuntos.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {value.map((document, index) => (
            <li
              key={document.mediaId}
              className="flex flex-col gap-3 rounded-md border border-border bg-background p-3"
            >
              <TextField
                name={`documents.${index}.title`}
                label={`Título del documento ${index + 1}`}
                value={document.title}
                onChange={(event) => updateTitle(index, event.target.value)}
                disabled={disabled}
              />
              <p className="font-body text-body text-muted">
                Archivo: {document.originalName} · {formatFileSize(document.sizeBytes)}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="tertiary"
                  onClick={() => move(index, -1)}
                  disabled={disabled || index === 0}
                  aria-label={`Subir ${document.title || 'documento'}`}
                >
                  Subir
                </Button>
                <Button
                  variant="tertiary"
                  onClick={() => move(index, 1)}
                  disabled={disabled || index === value.length - 1}
                  aria-label={`Bajar ${document.title || 'documento'}`}
                >
                  Bajar
                </Button>
                <Button
                  variant="danger"
                  onClick={() => remove(index)}
                  disabled={disabled}
                  aria-label={`Quitar ${document.title || 'documento'}`}
                >
                  Quitar
                </Button>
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
        description="Solo se muestran documentos públicos. Carga o publica archivos desde Medios."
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
                name="documentQuery"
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
            <Alert variant="warning" title="Alcanzaste el máximo de 20 documentos adjuntos." />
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
          {loading ? <LoadingState label="Cargando documentos" /> : null}
          {!loading && loadError === null && items.length === 0 ? (
            <p className="font-body text-body text-muted">
              {query.trim().length === 0
                ? 'No hay documentos públicos disponibles en Medios. Cárgalos o publícalos en Medios.'
                : 'No se encontraron documentos para la búsqueda.'}
            </p>
          ) : null}
          {!loading && items.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {items.map((media) => {
                const selected = selectedIds.has(media.id)
                return (
                  <li
                    key={media.id}
                    className="flex flex-col gap-2 rounded-md border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex flex-col gap-1">
                      <span className="font-body text-body font-semibold text-foreground">
                        {media.originalName}
                      </span>
                      <span className="font-body text-body text-muted">
                        {media.mimeType} · {formatFileSize(media.sizeBytes)}
                      </span>
                    </div>
                    <Button
                      variant={selected ? 'secondary' : 'primary'}
                      onClick={() => addDocument(media)}
                      disabled={selected || atLimit || disabled}
                      aria-label={
                        selected
                          ? `${media.originalName} ya agregado`
                          : `Agregar ${media.originalName}`
                      }
                    >
                      {selected ? 'Agregado' : 'Agregar'}
                    </Button>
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
