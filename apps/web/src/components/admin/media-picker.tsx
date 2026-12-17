'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Check } from 'lucide-react'
import { mediaListResponseSchema, type Media } from '@cpgmae/contracts/media'
import { IconActionButton } from '@/components/admin/icon-action'
import { Alert, Button, Dialog, LoadingState, TextField } from '@/components/ui'
import { createBrowserApi } from '@/lib/api/client'
import { toUserMessage } from '@/lib/api/errors'

export function MediaPicker({
  value,
  onChange,
  label = 'Imagen de portada',
}: {
  value: string | null
  onChange: (value: string | null) => void
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<Media[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  async function load(query: string) {
    const api = createBrowserApi()
    setLoading(true)
    setError(null)
    try {
      const response = await api.get('/admin/media', mediaListResponseSchema, {
        query: {
          kind: 'image',
          visibility: 'public',
          pageSize: 24,
          q: query.trim() || undefined,
        },
      })
      setItems(response?.data ?? [])
    } catch (loadError) {
      setError(toUserMessage(loadError))
    } finally {
      setLoading(false)
    }
  }

  function openPicker() {
    setOpen(true)
    void load('')
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="font-body text-body font-semibold text-foreground">{label}</span>
      <p className="font-body text-body text-muted">
        {value === null
          ? 'Sin imagen seleccionada.'
          : 'Imagen seleccionada. Puedes cambiarla o quitarla.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={openPicker}>
          {value === null ? 'Elegir medio' : 'Cambiar medio'}
        </Button>
        {value === null ? null : (
          <Button variant="tertiary" onClick={() => onChange(null)}>
            Quitar
          </Button>
        )}
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Biblioteca de medios"
        description="Solo se muestran imágenes públicas. Edita el texto alternativo en Medios."
        size="lg"
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <TextField
                name="q"
                type="search"
                label="Buscar por nombre"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void load(query)
                  }
                }}
              />
            </div>
            <Button type="button" onClick={() => void load(query)}>
              Buscar
            </Button>
          </div>
          {error === null ? null : <Alert variant="error" title={error} />}
          {loading ? <LoadingState label="Cargando medios" /> : null}
          {!loading && error === null && items.length === 0 ? (
            <p className="font-body text-body text-muted">No hay imágenes públicas disponibles.</p>
          ) : null}
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map((media) => (
              <li key={media.id} className="flex flex-col gap-2 rounded-md border border-border p-2">
                <div className="relative aspect-video overflow-hidden rounded-sm bg-surface">
                  <Image
                    src={`/api/v1/media/${media.id}`}
                    alt={media.altText ?? media.originalName}
                    width={320}
                    height={180}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="line-clamp-2 font-body text-body text-foreground">
                  {media.originalName}
                </p>
                <IconActionButton
                  icon={Check}
                  label={value === media.id ? 'Seleccionada' : 'Seleccionar'}
                  variant={value === media.id ? 'secondary' : 'primary'}
                  onClick={() => {
                    onChange(media.id)
                    setOpen(false)
                  }}
                />
              </li>
            ))}
          </ul>
        </div>
      </Dialog>
    </div>
  )
}
