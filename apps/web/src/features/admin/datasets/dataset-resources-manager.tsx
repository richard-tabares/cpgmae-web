'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, Download, ExternalLink, Pencil } from 'lucide-react'
import { z } from 'zod'
import {
  createDatasetResourceSchema,
  datasetResourceResponseSchema,
  updateDatasetResourceSchema,
  type DatasetDetail,
  type DatasetResource,
} from '@cpgmae/contracts/mission'
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  Dialog,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TextField,
  useToast,
} from '@/components/ui'
import { FileField } from '@/components/admin/file-field'
import { IconActionButton, IconActionLink } from '@/components/admin/icon-action'
import { adminMutate, adminMutateVoid } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { uploadAdminMedia } from '@/features/admin/upload-media'
import { formatFileSize } from '@/lib/format'
import { toUserMessage } from '@/lib/api/errors'

type Fields = { name: string; format: string; url: string }

const EMPTY: Fields = { name: '', format: '', url: '' }
const ACCEPT = '.csv,.json,.xlsx,.xls,.zip,.pdf,.xml,.geojson'

function errorsFrom(issues: { path: PropertyKey[]; message: string }[]) {
  const next: Record<string, string> = {}
  for (const issue of issues) {
    const key = issue.path[0]
    if (typeof key === 'string') next[key] = issue.message
  }
  return next
}

export function DatasetResourcesManager({
  dataset,
  canWrite,
}: {
  dataset: DatasetDetail
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState<Fields>(EMPTY)
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [working, setWorking] = useState(false)
  const [editing, setEditing] = useState<DatasetResource | null>(null)
  const [editForm, setEditForm] = useState<Fields>(EMPTY)
  const [editFile, setEditFile] = useState<File | null>(null)
  const [editMediaId, setEditMediaId] = useState<string | null>(null)
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [deleting, setDeleting] = useState<DatasetResource | null>(null)

  function update<K extends keyof Fields>(key: K, value: Fields[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (file === null && form.url.trim().length === 0) {
      setErrors({ url: 'Agrega un archivo o una URL para el recurso.' })
      return
    }

    try {
      setWorking(true)
      const mediaId = file === null ? null : await uploadAdminMedia(file)
      const parsed = createDatasetResourceSchema.safeParse({
        name: form.name.trim(),
        format: form.format.trim(),
        ...(mediaId === null ? {} : { mediaId }),
        ...(form.url.trim().length === 0 ? {} : { url: form.url.trim() }),
      })
      if (!parsed.success) {
        setErrors(errorsFrom(parsed.error.issues))
        return
      }
      await adminMutate((api, headers) =>
        api.post(
          `/admin/datasets/${dataset.id}/resources`,
          parsed.data,
          datasetResourceResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Recurso agregado', variant: 'success' })
      setForm(EMPTY)
      setFile(null)
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      else setFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setWorking(false)
    }
  }

  function openEdit(resource: DatasetResource) {
    setEditing(resource)
    setEditFile(null)
    setEditMediaId(resource.mediaId)
    setEditErrors({})
    setEditForm({ name: resource.name, format: resource.format, url: resource.url ?? '' })
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (editing === null) return
    setEditErrors({})

    if (editFile === null && editMediaId === null && editForm.url.trim().length === 0) {
      setEditErrors({ url: 'Agrega un archivo o una URL para el recurso.' })
      return
    }

    try {
      setWorking(true)
      const nextMediaId = editFile === null ? editMediaId : await uploadAdminMedia(editFile)
      const parsed = updateDatasetResourceSchema.safeParse({
        name: editForm.name.trim(),
        format: editForm.format.trim(),
        mediaId: nextMediaId,
        url: editForm.url.trim().length === 0 ? null : editForm.url.trim(),
      })
      if (!parsed.success) {
        setEditErrors(errorsFrom(parsed.error.issues))
        return
      }
      await adminMutate((api, headers) =>
        api.patch(
          `/admin/datasets/${dataset.id}/resources/${editing.id}`,
          parsed.data,
          datasetResourceResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Recurso actualizado', variant: 'success' })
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

  async function handleDelete() {
    if (deleting === null) return
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/datasets/${dataset.id}/resources/${deleting.id}`, z.unknown(), {
          headers,
        }),
      )
      toast({ title: 'Recurso retirado', variant: 'success' })
      setDeleting(null)
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo retirar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {canWrite ? (
        <form
          onSubmit={(event) => void handleAdd(event)}
          noValidate
          className="flex flex-col gap-4 rounded-md border border-border bg-background p-4"
        >
          <h2 className="font-heading text-h3 font-bold text-foreground">Nuevo recurso</h2>
          {formError === null ? null : <Alert variant="error" title={formError} />}
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="name"
              label="Nombre"
              required
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              error={errors.name}
            />
            <TextField
              name="format"
              label="Formato"
              description="Ej.: CSV, JSON, XLSX"
              required
              value={form.format}
              onChange={(event) => update('format', event.target.value)}
              error={errors.format}
            />
            <TextField
              name="url"
              type="url"
              label="URL del recurso"
              description="También puedes adjuntar un archivo."
              value={form.url}
              onChange={(event) => update('url', event.target.value)}
              error={errors.url}
            />
          </div>
          <FileField
            name="file"
            label="Archivo del recurso"
            accept={ACCEPT}
            description="CSV, JSON, XLSX, ZIP, PDF, XML o GeoJSON. Máximo 20 MB."
            error={errors.mediaId}
            onSelect={setFile}
            disabled={working}
          />
          <Button type="submit" isLoading={working} loadingLabel="Guardando">
            Agregar recurso
          </Button>
        </form>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar los recursos del dataset.
        </Alert>
      )}

      {dataset.resources.length === 0 ? (
        <p className="font-body text-body text-muted">Este dataset aún no tiene recursos.</p>
      ) : (
        <Table caption="Recursos del dataset">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Recurso</TableHeaderCell>
              <TableHeaderCell>Formato</TableHeaderCell>
              <TableHeaderCell>Fuente</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {dataset.resources.map((resource) => (
              <TableRow key={resource.id}>
                <TableCell>{resource.name}</TableCell>
                <TableCell>
                  <Badge variant="info">{resource.format}</Badge>
                </TableCell>
                <TableCell>
                  {resource.mediaId === null ? (
                    resource.url === null ? (
                      'Sin fuente'
                    ) : (
                      <IconActionLink
                        href={resource.url}
                        icon={ExternalLink}
                        label="Enlace externo"
                        native
                      />
                    )
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        {resource.mediaOriginalName ?? 'Descargar archivo'}
                        {formatFileSize(resource.mediaSizeBytes) === ''
                          ? ''
                          : ` (${formatFileSize(resource.mediaSizeBytes)})`}
                      </span>
                      <IconActionLink
                        href={`/api/v1/media/${resource.mediaId}`}
                        icon={Download}
                        label="Descargar archivo"
                        native
                      />
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  {canWrite ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <IconActionButton
                        icon={Pencil}
                        label="Editar"
                        variant="secondary"
                        onClick={() => openEdit(resource)}
                      />
                      <IconActionButton
                        icon={Archive}
                        label="Retirar"
                        variant="danger"
                        onClick={() => setDeleting(resource)}
                      />
                    </div>
                  ) : (
                    <span className="font-body text-body text-muted">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Editar recurso"
        size="lg"
      >
        <form onSubmit={(event) => void handleUpdate(event)} noValidate className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="editName"
              label="Nombre"
              required
              value={editForm.name}
              onChange={(event) => setEditForm((current) => ({ ...current, name: event.target.value }))}
              error={editErrors.name}
            />
            <TextField
              name="editFormat"
              label="Formato"
              required
              value={editForm.format}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, format: event.target.value }))
              }
              error={editErrors.format}
            />
            <TextField
              name="editUrl"
              type="url"
              label="URL del recurso"
              value={editForm.url}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, url: event.target.value }))
              }
              error={editErrors.url}
            />
          </div>
          <p className="font-body text-body text-muted">
            {editMediaId === null
              ? 'Sin archivo asociado.'
              : 'Archivo asociado. Puedes reemplazarlo o quitarlo.'}
          </p>
          <FileField
            name="editFile"
            label="Archivo del recurso"
            accept={ACCEPT}
            error={editErrors.mediaId}
            onSelect={setEditFile}
            disabled={working}
          />
          {editMediaId === null || editFile !== null ? null : (
            <Button variant="tertiary" onClick={() => setEditMediaId(null)} disabled={working}>
              Quitar archivo
            </Button>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" isLoading={working} loadingLabel="Guardando">
              Guardar cambios
            </Button>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title="Retirar recurso"
        description="El recurso dejará de estar disponible en el portal."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
