'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, Pencil } from 'lucide-react'
import { z } from 'zod'
import {
  BUDGET_ITEM_CATEGORIES,
  budgetItemResponseSchema,
  createBudgetItemSchema,
  updateBudgetItemSchema,
  type BudgetDetail,
  type BudgetItem,
  type BudgetItemCategory,
} from '@cpgmae/contracts/mission'
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  Dialog,
  Select,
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
import { formatCurrency } from '@/lib/format'
import { toUserMessage } from '@/lib/api/errors'

type Fields = {
  code: string
  name: string
  category: BudgetItemCategory
  assignedAmount: string
  executedAmount: string
  position: string
}

const EMPTY: Fields = {
  code: '',
  name: '',
  category: 'gasto',
  assignedAmount: '',
  executedAmount: '',
  position: '',
}

const CATEGORY_LABELS: Record<BudgetItemCategory, string> = {
  ingreso: 'Ingreso',
  gasto: 'Gasto',
}

function errorsFrom(issues: { path: PropertyKey[]; message: string }[]) {
  const next: Record<string, string> = {}
  for (const issue of issues) {
    const key = issue.path[0]
    if (typeof key === 'string') next[key] = issue.message
  }
  return next
}

export function BudgetItemsManager({
  budget,
  canWrite,
}: {
  budget: BudgetDetail
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState<Fields>(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [working, setWorking] = useState(false)
  const [editing, setEditing] = useState<BudgetItem | null>(null)
  const [editForm, setEditForm] = useState<Fields>(EMPTY)
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [deleting, setDeleting] = useState<BudgetItem | null>(null)

  const items = [...budget.items].sort((a, b) => a.position - b.position)

  function update<K extends keyof Fields>(key: K, value: Fields[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const parsed = createBudgetItemSchema.safeParse({
      code: form.code.trim(),
      name: form.name.trim(),
      category: form.category,
      ...(form.assignedAmount.trim().length === 0
        ? {}
        : { assignedAmount: form.assignedAmount.trim() }),
      ...(form.executedAmount.trim().length === 0
        ? {}
        : { executedAmount: form.executedAmount.trim() }),
      ...(form.position.trim().length === 0 ? {} : { position: Number(form.position) }),
    })
    if (!parsed.success) {
      setErrors(errorsFrom(parsed.error.issues))
      return
    }

    try {
      setWorking(true)
      await adminMutate((api, headers) =>
        api.post(`/admin/budgets/${budget.id}/items`, parsed.data, budgetItemResponseSchema, {
          headers,
        }),
      )
      toast({ title: 'Rubro agregado', variant: 'success' })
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

  function openEdit(item: BudgetItem) {
    setEditing(item)
    setEditErrors({})
    setEditForm({
      code: item.code,
      name: item.name,
      category: item.category,
      assignedAmount: item.assignedAmount,
      executedAmount: item.executedAmount,
      position: String(item.position),
    })
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (editing === null) return
    setEditErrors({})

    const parsed = updateBudgetItemSchema.safeParse({
      code: editForm.code.trim(),
      name: editForm.name.trim(),
      category: editForm.category,
      assignedAmount:
        editForm.assignedAmount.trim().length === 0 ? '0.00' : editForm.assignedAmount.trim(),
      executedAmount:
        editForm.executedAmount.trim().length === 0 ? '0.00' : editForm.executedAmount.trim(),
      ...(editForm.position.trim().length === 0
        ? {}
        : { position: Number(editForm.position) }),
    })
    if (!parsed.success) {
      setEditErrors(errorsFrom(parsed.error.issues))
      return
    }

    try {
      setWorking(true)
      await adminMutate((api, headers) =>
        api.patch(
          `/admin/budgets/${budget.id}/items/${editing.id}`,
          parsed.data,
          budgetItemResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Rubro actualizado', variant: 'success' })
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
        api.delete(`/admin/budgets/${budget.id}/items/${deleting.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Rubro retirado', variant: 'success' })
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
          <h2 className="font-heading text-h3 font-bold text-foreground">Nuevo rubro</h2>
          {formError === null ? null : <Alert variant="error" title={formError} />}
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="code"
              label="Código"
              required
              value={form.code}
              onChange={(event) => update('code', event.target.value)}
              error={errors.code}
            />
            <TextField
              name="name"
              label="Concepto"
              required
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              error={errors.name}
            />
            <Select
              name="category"
              label="Categoría"
              required
              value={form.category}
              onChange={(event) =>
                update('category', event.target.value as BudgetItemCategory)
              }
              error={errors.category}
            >
              {BUDGET_ITEM_CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {CATEGORY_LABELS[value]}
                </option>
              ))}
            </Select>
            <TextField
              name="position"
              type="number"
              min={0}
              label="Posición"
              value={form.position}
              onChange={(event) => update('position', event.target.value)}
              error={errors.position}
            />
            <TextField
              name="assignedAmount"
              label="Valor asignado"
              description="Solo números y hasta dos decimales."
              value={form.assignedAmount}
              onChange={(event) => update('assignedAmount', event.target.value)}
              error={errors.assignedAmount}
            />
            <TextField
              name="executedAmount"
              label="Valor ejecutado"
              description="Solo números y hasta dos decimales."
              value={form.executedAmount}
              onChange={(event) => update('executedAmount', event.target.value)}
              error={errors.executedAmount}
            />
          </div>
          <Button type="submit" isLoading={working} loadingLabel="Guardando">
            Agregar rubro
          </Button>
        </form>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar los rubros del presupuesto.
        </Alert>
      )}

      {items.length === 0 ? (
        <p className="font-body text-body text-muted">Este presupuesto aún no tiene rubros.</p>
      ) : (
        <Table caption="Rubros del presupuesto">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Código</TableHeaderCell>
              <TableHeaderCell>Concepto</TableHeaderCell>
              <TableHeaderCell>Categoría</TableHeaderCell>
              <TableHeaderCell>Asignado</TableHeaderCell>
              <TableHeaderCell>Ejecutado</TableHeaderCell>
              <TableHeaderCell>Posición</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.code}</TableCell>
                <TableCell>{item.name}</TableCell>
                <TableCell>
                  <Badge variant={item.category === 'ingreso' ? 'success' : 'info'}>
                    {CATEGORY_LABELS[item.category]}
                  </Badge>
                </TableCell>
                <TableCell>{formatCurrency(item.assignedAmount)}</TableCell>
                <TableCell>{formatCurrency(item.executedAmount)}</TableCell>
                <TableCell>{item.position}</TableCell>
                <TableCell>
                  {canWrite ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <IconActionButton
                        icon={Pencil}
                        label="Editar"
                        variant="secondary"
                        onClick={() => openEdit(item)}
                      />
                      <IconActionButton
                        icon={Archive}
                        label="Retirar"
                        variant="danger"
                        onClick={() => setDeleting(item)}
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

      <Dialog open={editing !== null} onClose={() => setEditing(null)} title="Editar rubro" size="lg">
        <form onSubmit={(event) => void handleUpdate(event)} noValidate className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="editCode"
              label="Código"
              required
              value={editForm.code}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, code: event.target.value }))
              }
              error={editErrors.code}
            />
            <TextField
              name="editName"
              label="Concepto"
              required
              value={editForm.name}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, name: event.target.value }))
              }
              error={editErrors.name}
            />
            <Select
              name="editCategory"
              label="Categoría"
              required
              value={editForm.category}
              onChange={(event) =>
                setEditForm((current) => ({
                  ...current,
                  category: event.target.value as BudgetItemCategory,
                }))
              }
              error={editErrors.category}
            >
              {BUDGET_ITEM_CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {CATEGORY_LABELS[value]}
                </option>
              ))}
            </Select>
            <TextField
              name="editPosition"
              type="number"
              min={0}
              label="Posición"
              value={editForm.position}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, position: event.target.value }))
              }
              error={editErrors.position}
            />
            <TextField
              name="editAssignedAmount"
              label="Valor asignado"
              value={editForm.assignedAmount}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, assignedAmount: event.target.value }))
              }
              error={editErrors.assignedAmount}
            />
            <TextField
              name="editExecutedAmount"
              label="Valor ejecutado"
              value={editForm.executedAmount}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, executedAmount: event.target.value }))
              }
              error={editErrors.executedAmount}
            />
          </div>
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
        title="Retirar rubro"
        description="El rubro dejará de formar parte de los totales del presupuesto."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
