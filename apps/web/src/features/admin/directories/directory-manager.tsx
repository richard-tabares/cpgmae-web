'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, Pencil } from 'lucide-react'
import { z } from 'zod'
import {
  createDirectoryEntrySchema,
  directoryEntryResponseSchema,
  updateDirectoryEntrySchema,
  type DirectoryEntry,
} from '@cpgmae/contracts/content'
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TextField,
  useToast,
} from '@/components/ui'
import { IconActionButton } from '@/components/admin/icon-action'
import { adminMutate, adminMutateVoid } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

type Fields = {
  dependency: string
  name: string
  address: string
  phone: string
  email: string
}

const EMPTY: Fields = {
  dependency: '',
  name: '',
  address: '',
  phone: '',
  email: '',
}

function toPayload(fields: Fields) {
  return {
    dependency: fields.dependency.trim(),
    name: fields.name.trim(),
    address: fields.address.trim().length === 0 ? null : fields.address.trim(),
    phone: fields.phone.trim(),
    email: fields.email.trim(),
  }
}

function fieldErrorsFrom(issues: z.ZodIssue[]): Record<string, string> {
  const next: Record<string, string> = {}
  for (const issue of issues) {
    const key = issue.path[0]
    if (typeof key === 'string') next[key] = issue.message
  }
  return next
}

export function DirectoryManager({
  entries,
  canWrite,
}: {
  entries: DirectoryEntry[]
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState<Fields>(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [working, setWorking] = useState(false)
  const [editing, setEditing] = useState<DirectoryEntry | null>(null)
  const [editForm, setEditForm] = useState<Fields>(EMPTY)
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [deleting, setDeleting] = useState<DirectoryEntry | null>(null)

  const ordered = [...entries].sort(
    (a, b) =>
      a.position - b.position || a.createdAt.localeCompare(b.createdAt),
  )
  const active = ordered.filter((entry) => entry.deletedAt === null)

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const parsed = createDirectoryEntrySchema.safeParse(toPayload(form))
    if (!parsed.success) {
      setErrors(fieldErrorsFrom(parsed.error.issues))
      return
    }

    try {
      setWorking(true)
      await adminMutate((api, headers) =>
        api.post('/admin/directories', parsed.data, directoryEntryResponseSchema, { headers }),
      )
      toast({ title: 'Registro creado', variant: 'success' })
      setForm(EMPTY)
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      else setFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setWorking(false)
    }
  }

  function openEdit(entry: DirectoryEntry) {
    setEditing(entry)
    setEditErrors({})
    setEditForm({
      dependency: entry.dependency,
      name: entry.name,
      address: entry.address ?? '',
      phone: entry.phone,
      email: entry.email,
    })
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (editing === null) return

    setEditErrors({})
    const parsed = updateDirectoryEntrySchema.safeParse(toPayload(editForm))
    if (!parsed.success) {
      setEditErrors(fieldErrorsFrom(parsed.error.issues))
      return
    }

    try {
      setWorking(true)
      await adminMutate((api, headers) =>
        api.patch(
          `/admin/directories/${editing.id}`,
          parsed.data,
          directoryEntryResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Cambios guardados', variant: 'success' })
      setEditing(null)
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setEditErrors(fieldErrors)
      else {
        toast({
          title: 'No se pudo actualizar',
          description: toUserMessage(error),
          variant: 'error',
        })
      }
    } finally {
      setWorking(false)
    }
  }

  async function handleDelete() {
    if (deleting === null) return
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/directories/${deleting.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Registro retirado', variant: 'success' })
      setDeleting(null)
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

  async function handleRestore(entry: DirectoryEntry) {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.post(`/admin/directories/${entry.id}/restore`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Registro restaurado', variant: 'success' })
      router.refresh()
    } catch (error) {
      toast({
        title: 'No se pudo restaurar',
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(false)
    }
  }

  async function handleMove(entry: DirectoryEntry, direction: 'up' | 'down') {
    const index = active.findIndex((item) => item.id === entry.id)
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (index < 0 || targetIndex < 0 || targetIndex >= active.length) return

    const reordered = [...active]
    const [moved] = reordered.splice(index, 1)
    if (moved === undefined) return
    reordered.splice(targetIndex, 0, moved)
    const positions = active.map((item) => item.position)

    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.put(
          '/admin/directories/order',
          {
            items: reordered.map((item, position) => ({
              id: item.id,
              position: positions[position] ?? position,
            })),
          },
          z.unknown(),
          { headers },
        ),
      )
      router.refresh()
    } catch (error) {
      toast({
        title: 'No se pudo reordenar',
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {canWrite ? (
        <form
          onSubmit={(event) => void handleCreate(event)}
          noValidate
          className="flex flex-col gap-4 rounded-md border border-border bg-background p-4"
        >
          <h2 className="font-heading text-h3 font-bold text-foreground">
            Nuevo registro del directorio
          </h2>
          {formError === null ? null : <Alert variant="error" title={formError} />}
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="dependency"
              label="Dependencia"
              required
              value={form.dependency}
              onChange={(event) =>
                setForm((current) => ({ ...current, dependency: event.target.value }))
              }
              error={errors.dependency}
            />
            <TextField
              name="name"
              label="Nombre"
              required
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              error={errors.name}
            />
            <TextField
              name="address"
              label="Dirección"
              value={form.address}
              onChange={(event) =>
                setForm((current) => ({ ...current, address: event.target.value }))
              }
              error={errors.address}
            />
            <TextField
              name="phone"
              label="Teléfono"
              required
              value={form.phone}
              onChange={(event) =>
                setForm((current) => ({ ...current, phone: event.target.value }))
              }
              error={errors.phone}
            />
            <TextField
              name="email"
              label="Email"
              type="email"
              required
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({ ...current, email: event.target.value }))
              }
              error={errors.email}
            />
          </div>
          <Button type="submit" isLoading={working} loadingLabel="Creando">
            Crear registro
          </Button>
        </form>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar el directorio institucional.
        </Alert>
      )}

      {ordered.length === 0 ? (
        <EmptyState
          title="No hay registros en el directorio institucional"
          description={
            canWrite
              ? 'Crea el primer registro para publicarlo en el portal.'
              : 'Aún no se han creado registros.'
          }
        />
      ) : (
        <Table caption="Listado del directorio institucional">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Dependencia</TableHeaderCell>
              <TableHeaderCell>Nombre</TableHeaderCell>
              <TableHeaderCell>Dirección</TableHeaderCell>
              <TableHeaderCell>Teléfono</TableHeaderCell>
              <TableHeaderCell>Email</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ordered.map((entry) => {
              const activeIndex = active.findIndex((item) => item.id === entry.id)
              return (
                <TableRow key={entry.id}>
                  <TableCell>{entry.dependency}</TableCell>
                  <TableCell>{entry.name}</TableCell>
                  <TableCell>{entry.address ?? '—'}</TableCell>
                  <TableCell>{entry.phone}</TableCell>
                  <TableCell>{entry.email}</TableCell>
                  <TableCell>
                    {entry.deletedAt === null ? (
                      <Badge variant="success">Activo</Badge>
                    ) : (
                      <Badge variant="error">Retirado</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {canWrite ? (
                      <div className="flex flex-wrap gap-2">
                        {entry.deletedAt === null ? (
                          <>
                            <IconActionButton
                              icon={Pencil}
                              label="Editar"
                              variant="tertiary"
                              onClick={() => openEdit(entry)}
                            />
                            <IconActionButton
                              icon={ArrowUp}
                              label="Subir"
                              variant="tertiary"
                              onClick={() => void handleMove(entry, 'up')}
                              disabled={activeIndex <= 0 || working}
                            />
                            <IconActionButton
                              icon={ArrowDown}
                              label="Bajar"
                              variant="tertiary"
                              onClick={() => void handleMove(entry, 'down')}
                              disabled={
                                activeIndex < 0 || activeIndex === active.length - 1 || working
                              }
                            />
                            <IconActionButton
                              icon={Archive}
                              label="Retirar"
                              variant="danger"
                              onClick={() => setDeleting(entry)}
                            />
                          </>
                        ) : (
                          <IconActionButton
                            icon={ArchiveRestore}
                            label="Restaurar"
                            variant="secondary"
                            onClick={() => void handleRestore(entry)}
                            isLoading={working}
                          />
                        )}
                      </div>
                    ) : null}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Editar registro del directorio"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={working}>
              Cancelar
            </Button>
            <Button
              type="submit"
              form="directory-entry-edit"
              isLoading={working}
              loadingLabel="Guardando"
            >
              Guardar
            </Button>
          </>
        }
      >
        <form
          id="directory-entry-edit"
          onSubmit={(event) => void handleUpdate(event)}
          noValidate
          className="flex flex-col gap-4"
        >
          <TextField
            name="edit-dependency"
            label="Dependencia"
            required
            value={editForm.dependency}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, dependency: event.target.value }))
            }
            error={editErrors.dependency}
          />
          <TextField
            name="edit-name"
            label="Nombre"
            required
            value={editForm.name}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, name: event.target.value }))
            }
            error={editErrors.name}
          />
          <TextField
            name="edit-address"
            label="Dirección"
            value={editForm.address}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, address: event.target.value }))
            }
            error={editErrors.address}
          />
          <TextField
            name="edit-phone"
            label="Teléfono"
            required
            value={editForm.phone}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, phone: event.target.value }))
            }
            error={editErrors.phone}
          />
          <TextField
            name="edit-email"
            label="Email"
            type="email"
            required
            value={editForm.email}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, email: event.target.value }))
            }
            error={editErrors.email}
          />
        </form>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title="Retirar registro del directorio"
        description="El registro dejará de mostrarse en el portal. Podrás restaurarlo después."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
