'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArchiveRestore, ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react'
import { z } from 'zod'
import {
  createMenuItemSchema,
  menuItemResponseSchema,
  updateMenuItemSchema,
  type Menu,
  type MenuItem,
} from '@cpgmae/contracts/content'
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  Dialog,
  Select,
  TextField,
  useToast,
} from '@/components/ui'
import { IconActionButton } from '@/components/admin/icon-action'
import { adminMutate, adminMutateVoid } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

type TreeNode = MenuItem & { children: TreeNode[] }

function buildTree(items: MenuItem[]): TreeNode[] {
  const map = new Map<string, TreeNode>()
  for (const item of items) map.set(item.id, { ...item, children: [] })
  const roots: TreeNode[] = []
  for (const item of items) {
    const node = map.get(item.id)
    if (node === undefined) continue
    const parent = item.parentId === null ? undefined : map.get(item.parentId)
    if (parent === undefined) roots.push(node)
    else parent.children.push(node)
  }
  const sort = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => a.position - b.position || a.label.localeCompare(b.label))
    for (const node of nodes) sort(node.children)
  }
  sort(roots)
  return roots
}

function descendantIds(items: MenuItem[], itemId: string): Set<string> {
  const children = new Map<string, string[]>()
  for (const item of items) {
    if (item.parentId === null) continue
    children.set(item.parentId, [...(children.get(item.parentId) ?? []), item.id])
  }
  const result = new Set<string>()
  const stack = [...(children.get(itemId) ?? [])]
  while (stack.length > 0) {
    const current = stack.pop()
    if (current === undefined || result.has(current)) continue
    result.add(current)
    stack.push(...(children.get(current) ?? []))
  }
  return result
}

type ItemForm = {
  label: string
  linkType: MenuItem['linkType']
  url: string
  target: MenuItem['target']
  parentId: string
  visible: boolean
}

const EMPTY_FORM: ItemForm = {
  label: '',
  linkType: 'internal',
  url: '',
  target: '_self',
  parentId: '',
  visible: true,
}

export function MenuItemsManager({ menu, canWrite }: { menu: Menu; canWrite: boolean }) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState<ItemForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [working, setWorking] = useState(false)
  const [editing, setEditing] = useState<MenuItem | null>(null)
  const [editForm, setEditForm] = useState<ItemForm>(EMPTY_FORM)
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [deleting, setDeleting] = useState<MenuItem | null>(null)

  const tree = buildTree(menu.items)
  const parentOptions = menu.items.filter((item) => item.deletedAt === null)
  const editParentOptions =
    editing === null
      ? parentOptions
      : (() => {
          const excluded = descendantIds(menu.items, editing.id)
          return parentOptions.filter((item) => item.id !== editing.id && !excluded.has(item.id))
        })()

  function update<K extends keyof ItemForm>(key: K, value: ItemForm[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function updateEdit<K extends keyof ItemForm>(key: K, value: ItemForm[K]) {
    setEditForm((current) => ({ ...current, [key]: value }))
  }

  function parentIdValue(value: string): string | null {
    return value.length === 0 ? null : value
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const parentId = parentIdValue(form.parentId)
    const siblings = menu.items.filter(
      (item) => item.deletedAt === null && item.parentId === parentId,
    )
    const payload = {
      label: form.label.trim(),
      linkType: form.linkType,
      url: form.url.trim(),
      target: form.target,
      parentId,
      position: siblings.length,
      visible: form.visible,
    }
    const parsed = createMenuItemSchema.safeParse(payload)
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
        api.post(`/admin/menus/${menu.id}/items`, parsed.data, menuItemResponseSchema, {
          headers,
        }),
      )
      toast({ title: 'Ítem agregado', variant: 'success' })
      setForm({ ...EMPTY_FORM, parentId: form.parentId })
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      else setFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setWorking(false)
    }
  }

  function openEdit(item: MenuItem) {
    setEditing(item)
    setEditErrors({})
    setEditForm({
      label: item.label,
      linkType: item.linkType,
      url: item.url,
      target: item.target,
      parentId: item.parentId ?? '',
      visible: item.visible,
    })
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (editing === null) return
    setEditErrors({})

    const payload = {
      label: editForm.label.trim(),
      linkType: editForm.linkType,
      url: editForm.url.trim(),
      target: editForm.target,
      parentId: parentIdValue(editForm.parentId),
      visible: editForm.visible,
    }
    const parsed = updateMenuItemSchema.safeParse(payload)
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
          `/admin/menus/${menu.id}/items/${editing.id}`,
          parsed.data,
          menuItemResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Ítem actualizado', variant: 'success' })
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
        api.delete(`/admin/menus/${menu.id}/items/${deleting.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Ítem eliminado', variant: 'success' })
      setDeleting(null)
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo eliminar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  async function handleRestore(item: MenuItem) {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.post(`/admin/menus/${menu.id}/items/${item.id}/restore`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Ítem restaurado', variant: 'success' })
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo restaurar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  async function handleMove(item: MenuItem, direction: 'up' | 'down') {
    const siblings = menu.items
      .filter((entry) => entry.deletedAt === null && entry.parentId === item.parentId)
      .sort((a, b) => a.position - b.position)
    const index = siblings.findIndex((entry) => entry.id === item.id)
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (index < 0 || targetIndex < 0 || targetIndex >= siblings.length) return

    const reordered = [...siblings]
    const [moved] = reordered.splice(index, 1)
    if (moved === undefined) return
    reordered.splice(targetIndex, 0, moved)

    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.put(
          `/admin/menus/${menu.id}/items/order`,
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

  function renderNodes(nodes: TreeNode[], depth = 0) {
    return (
      <ul className={depth === 0 ? 'flex flex-col gap-2' : 'mt-2 flex flex-col gap-2 border-l border-border pl-4'}>
        {nodes.map((node) => {
          const siblings = menu.items
            .filter((entry) => entry.deletedAt === null && entry.parentId === node.parentId)
            .sort((a, b) => a.position - b.position)
          const index = siblings.findIndex((entry) => entry.id === node.id)
          return (
            <li key={node.id} className="flex flex-col gap-2">
              <div className="flex flex-col gap-2 rounded-md border border-border bg-background p-3 md:flex-row md:items-start md:justify-between">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-body text-body font-semibold text-foreground">
                      {node.label}
                    </span>
                    {node.visible ? null : <Badge variant="warning">Oculto</Badge>}
                    {node.deletedAt === null ? null : <Badge variant="error">Retirado</Badge>}
                    <Badge variant="neutral">{node.linkType === 'internal' ? 'Interno' : 'Externo'}</Badge>
                    {node.target === '_blank' ? <Badge variant="info">Nueva pestaña</Badge> : null}
                  </div>
                  <span className="break-all font-body text-body text-muted">{node.url}</span>
                  {node.warnings.length === 0 ? null : (
                    <ul className="list-inside list-disc font-body text-body text-warning">
                      {node.warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  )}
                </div>
                {canWrite ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {node.deletedAt === null ? (
                      <>
                        <IconActionButton
                          icon={Pencil}
                          label="Editar"
                          variant="tertiary"
                          onClick={() => openEdit(node)}
                        />
                        <IconActionButton
                          icon={ArrowUp}
                          label="Subir"
                          variant="tertiary"
                          onClick={() => void handleMove(node, 'up')}
                          disabled={index <= 0 || working}
                        />
                        <IconActionButton
                          icon={ArrowDown}
                          label="Bajar"
                          variant="tertiary"
                          onClick={() => void handleMove(node, 'down')}
                          disabled={index === siblings.length - 1 || working}
                        />
                        <IconActionButton
                          icon={Trash2}
                          label="Eliminar"
                          variant="danger"
                          onClick={() => setDeleting(node)}
                        />
                      </>
                    ) : (
                      <IconActionButton
                        icon={ArchiveRestore}
                        label="Restaurar"
                        variant="secondary"
                        onClick={() => void handleRestore(node)}
                        isLoading={working}
                      />
                    )}
                  </div>
                ) : null}
              </div>
              {node.children.length > 0 ? renderNodes(node.children, depth + 1) : null}
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {canWrite ? (
        <form
          onSubmit={(event) => void handleAdd(event)}
          noValidate
          className="flex flex-col gap-4 rounded-md border border-border bg-background p-4"
        >
          <h2 className="font-heading text-h3 font-bold text-foreground">Agregar ítem</h2>
          {formError === null ? null : <Alert variant="error" title={formError} />}
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="label"
              label="Etiqueta"
              required
              value={form.label}
              onChange={(event) => update('label', event.target.value)}
              error={errors.label}
            />
            <Select
              name="parentId"
              label="Padre"
              value={form.parentId}
              onChange={(event) => update('parentId', event.target.value)}
              error={errors.parentId}
            >
              <option value="">Nivel raíz</option>
              {parentOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </Select>
            <Select
              name="linkType"
              label="Tipo de enlace"
              value={form.linkType}
              onChange={(event) => update('linkType', event.target.value as MenuItem['linkType'])}
              error={errors.linkType}
            >
              <option value="internal">Interno</option>
              <option value="external">Externo</option>
            </Select>
            <TextField
              name="url"
              label="URL"
              description="Ruta interna (por ejemplo /noticias) o URL HTTP/HTTPS."
              required
              value={form.url}
              onChange={(event) => update('url', event.target.value)}
              error={errors.url}
            />
            <Select
              name="target"
              label="Destino"
              value={form.target}
              onChange={(event) => update('target', event.target.value as MenuItem['target'])}
              error={errors.target}
            >
              <option value="_self">Misma pestaña</option>
              <option value="_blank">Nueva pestaña</option>
            </Select>
            <div className="flex items-center">
              <Checkbox
                name="visible"
                label="Visible en el portal"
                checked={form.visible}
                onChange={(event) => update('visible', event.target.checked)}
              />
            </div>
          </div>
          <Button type="submit" isLoading={working} loadingLabel="Agregando">
            Agregar ítem
          </Button>
        </form>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar los ítems del menú.
        </Alert>
      )}

      {tree.length === 0 ? (
        <p className="font-body text-body text-muted">Este menú no tiene ítems.</p>
      ) : (
        renderNodes(tree)
      )}

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Editar ítem"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={working}>
              Cancelar
            </Button>
            <Button
              type="submit"
              form={`menu-item-edit-${menu.id}`}
              isLoading={working}
              loadingLabel="Guardando"
            >
              Guardar
            </Button>
          </>
        }
      >
        <form
          id={`menu-item-edit-${menu.id}`}
          onSubmit={(event) => void handleUpdate(event)}
          noValidate
          className="flex flex-col gap-4"
        >
          <TextField
            name="edit-label"
            label="Etiqueta"
            required
            value={editForm.label}
            onChange={(event) => updateEdit('label', event.target.value)}
            error={editErrors.label}
          />
          <Select
            name="edit-parentId"
            label="Padre"
            value={editForm.parentId}
            onChange={(event) => updateEdit('parentId', event.target.value)}
            error={editErrors.parentId}
          >
            <option value="">Nivel raíz</option>
            {editParentOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </Select>
          <Select
            name="edit-linkType"
            label="Tipo de enlace"
            value={editForm.linkType}
            onChange={(event) =>
              updateEdit('linkType', event.target.value as MenuItem['linkType'])
            }
            error={editErrors.linkType}
          >
            <option value="internal">Interno</option>
            <option value="external">Externo</option>
          </Select>
          <TextField
            name="edit-url"
            label="URL"
            required
            value={editForm.url}
            onChange={(event) => updateEdit('url', event.target.value)}
            error={editErrors.url}
          />
          <Select
            name="edit-target"
            label="Destino"
            value={editForm.target}
            onChange={(event) => updateEdit('target', event.target.value as MenuItem['target'])}
            error={editErrors.target}
          >
            <option value="_self">Misma pestaña</option>
            <option value="_blank">Nueva pestaña</option>
          </Select>
          <Checkbox
            name="edit-visible"
            label="Visible en el portal"
            checked={editForm.visible}
            onChange={(event) => updateEdit('visible', event.target.checked)}
          />
        </form>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title="Eliminar ítem"
        description="El ítem se marcará como retirado. Elimina primero sus hijos si los tiene."
        confirmLabel="Eliminar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
