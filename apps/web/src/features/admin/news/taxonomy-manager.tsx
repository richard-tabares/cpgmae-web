'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Trash2 } from 'lucide-react'
import { z } from 'zod'
import type { NewsCategory, NewsTag } from '@cpgmae/contracts/content'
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
  Tabs,
  TextField,
  useToast,
} from '@/components/ui'
import { IconActionButton } from '@/components/admin/icon-action'
import { adminMutateVoid } from '@/features/admin/client'
import { getFieldErrors } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

type TaxonomyKind = 'categories' | 'tags'
type Item = NewsCategory | NewsTag

function hasDescription(item: Item): item is NewsCategory {
  return 'description' in item
}

function buildPayload(kind: TaxonomyKind, name: string, description: string) {
  const trimmed = name.trim()
  if (trimmed.length === 0) return null
  if (kind === 'categories') {
    return {
      name: trimmed,
      ...(description.trim().length === 0 ? {} : { description: description.trim() }),
    }
  }
  return { name: trimmed }
}

function TaxonomySection({
  kind,
  items,
  canWrite,
}: {
  kind: TaxonomyKind
  items: Item[]
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [createName, setCreateName] = useState('')
  const [createDescription, setCreateDescription] = useState('')
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({})
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [working, setWorking] = useState(false)
  const [editing, setEditing] = useState<Item | null>(null)
  const [deleting, setDeleting] = useState<Item | null>(null)

  const basePath = `/admin/news/${kind}`
  const noun = kind === 'categories' ? 'categoría' : 'etiqueta'

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCreateErrors({})
    const data = buildPayload(kind, createName, createDescription)
    if (data === null) {
      setCreateErrors({ name: 'El nombre es obligatorio.' })
      return
    }

    try {
      setWorking(true)
      await adminMutateVoid((api, headers) => api.post(basePath, data, z.unknown(), { headers }))
      toast({ title: `${noun} creada`, variant: 'success' })
      setCreateName('')
      setCreateDescription('')
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) {
        setCreateErrors(fieldErrors)
      } else {
        toast({
          title: `No se pudo crear la ${noun}`,
          description: toUserMessage(error),
          variant: 'error',
        })
      }
    } finally {
      setWorking(false)
    }
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (editing === null) return
    setEditErrors({})
    const data = buildPayload(kind, editName, editDescription)
    if (data === null) {
      setEditErrors({ name: 'El nombre es obligatorio.' })
      return
    }

    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.patch(`${basePath}/${editing.id}`, data, z.unknown(), { headers }),
      )
      toast({ title: `${noun} actualizada`, variant: 'success' })
      setEditing(null)
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) {
        setEditErrors(fieldErrors)
      } else {
        toast({
          title: `No se pudo actualizar la ${noun}`,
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
        api.delete(`${basePath}/${deleting.id}`, z.unknown(), { headers }),
      )
      toast({ title: `${noun} eliminada`, variant: 'success' })
      setDeleting(null)
      router.refresh()
    } catch (error) {
      toast({
        title: `No se pudo eliminar la ${noun}`,
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(false)
    }
  }

  function openEdit(item: Item) {
    setEditing(item)
    setEditName(item.name)
    setEditDescription(hasDescription(item) ? (item.description ?? '') : '')
    setEditErrors({})
  }

  return (
    <div className="flex flex-col gap-6">
      {canWrite ? (
        <form
          onSubmit={(event) => void handleCreate(event)}
          noValidate
          className="flex flex-col gap-3 rounded-md border border-border bg-background p-4"
        >
          <div className="grid gap-3 md:grid-cols-2">
            <TextField
              name="create-name"
              label="Nombre"
              required
              value={createName}
              onChange={(event) => setCreateName(event.target.value)}
              error={createErrors.name}
            />
            {kind === 'categories' ? (
              <TextField
                name="create-description"
                label="Descripción"
                value={createDescription}
                onChange={(event) => setCreateDescription(event.target.value)}
                error={createErrors.description}
              />
            ) : null}
          </div>
          <Button type="submit" isLoading={working} loadingLabel="Creando">
            Crear {noun}
          </Button>
        </form>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar {noun}s.
        </Alert>
      )}

      <Table caption={`Listado de ${noun}s`}>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Nombre</TableHeaderCell>
            <TableHeaderCell>Slug</TableHeaderCell>
            <TableHeaderCell>Noticias</TableHeaderCell>
            {canWrite ? <TableHeaderCell>Acciones</TableHeaderCell> : null}
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>{item.name}</TableCell>
              <TableCell>{item.slug}</TableCell>
              <TableCell>
                <Badge variant={item.newsCount > 0 ? 'info' : 'neutral'}>{item.newsCount}</Badge>
              </TableCell>
              {canWrite ? (
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    <IconActionButton
                      icon={Pencil}
                      label="Editar"
                      variant="tertiary"
                      onClick={() => openEdit(item)}
                    />
                    <IconActionButton
                      icon={Trash2}
                      label="Eliminar"
                      variant="danger"
                      onClick={() => setDeleting(item)}
                      disabled={item.newsCount > 0}
                    />
                  </div>
                </TableCell>
              ) : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={`Editar ${noun}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={working}>
              Cancelar
            </Button>
            <Button type="submit" form={`taxonomy-edit-${kind}`} isLoading={working}>
              Guardar
            </Button>
          </>
        }
      >
        <form
          id={`taxonomy-edit-${kind}`}
          onSubmit={(event) => void handleUpdate(event)}
          noValidate
          className="flex flex-col gap-4"
        >
          <TextField
            name="edit-name"
            label="Nombre"
            required
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
            error={editErrors.name}
          />
          {kind === 'categories' ? (
            <TextField
              name="edit-description"
              label="Descripción"
              value={editDescription}
              onChange={(event) => setEditDescription(event.target.value)}
              error={editErrors.description}
            />
          ) : null}
        </form>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title={`Eliminar ${noun}`}
        description="La eliminación es lógica y no afecta noticias asociadas. Si tiene noticias, el sistema la bloqueará."
        confirmLabel="Eliminar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}

export function TaxonomyManager({
  categories,
  tags,
  canWrite,
}: {
  categories: NewsCategory[]
  tags: NewsTag[]
  canWrite: boolean
}) {
  return (
    <Tabs
      ariaLabel="Categorías y etiquetas"
      tabs={[
        {
          id: 'categorias',
          label: 'Categorías',
          content: <TaxonomySection kind="categories" items={categories} canWrite={canWrite} />,
        },
        {
          id: 'etiquetas',
          label: 'Etiquetas',
          content: <TaxonomySection kind="tags" items={tags} canWrite={canWrite} />,
        },
      ]}
    />
  )
}
