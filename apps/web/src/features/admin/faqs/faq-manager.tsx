'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, Pencil } from 'lucide-react'
import { z } from 'zod'
import {
  createFaqSchema,
  faqResponseSchema,
  updateFaqSchema,
  type Faq,
} from '@cpgmae/contracts/content'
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
import { HtmlEditor } from '@/components/admin/html-editor'
import { IconActionButton } from '@/components/admin/icon-action'
import { adminMutate, adminMutateVoid } from '@/features/admin/client'
import { PermanentDeleteAction } from '@/features/admin/permanent-delete-action'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

type Fields = { question: string; category: string; answerHtml: string }

const EMPTY: Fields = { question: '', category: '', answerHtml: '' }

export function FaqManager({
  faqs,
  canWrite,
  canPurge = false,
}: {
  faqs: Faq[]
  canWrite: boolean
  canPurge?: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState<Fields>(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [working, setWorking] = useState(false)
  const [editing, setEditing] = useState<Faq | null>(null)
  const [editForm, setEditForm] = useState<Fields>(EMPTY)
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [deleting, setDeleting] = useState<Faq | null>(null)

  const ordered = [...faqs].sort(
    (a, b) => a.category.localeCompare(b.category) || a.position - b.position,
  )

  function siblingsOf(faq: Faq): Faq[] {
    return ordered.filter(
      (entry) => entry.category === faq.category && entry.deletedAt === null,
    )
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const payload = {
      question: form.question.trim(),
      category: form.category.trim(),
      answerHtml: form.answerHtml,
    }
    const parsed = createFaqSchema.safeParse(payload)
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
        api.post('/admin/faqs', parsed.data, faqResponseSchema, { headers }),
      )
      toast({ title: 'Pregunta creada', variant: 'success' })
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

  function openEdit(faq: Faq) {
    setEditing(faq)
    setEditErrors({})
    setEditForm({
      question: faq.question,
      category: faq.category,
      answerHtml: faq.answerHtml,
    })
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (editing === null) return
    setEditErrors({})

    const payload = {
      question: editForm.question.trim(),
      category: editForm.category.trim(),
      answerHtml: editForm.answerHtml,
    }
    const parsed = updateFaqSchema.safeParse(payload)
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
        api.patch(`/admin/faqs/${editing.id}`, parsed.data, faqResponseSchema, { headers }),
      )
      toast({ title: 'Pregunta actualizada', variant: 'success' })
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
        api.delete(`/admin/faqs/${deleting.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Pregunta retirada', variant: 'success' })
      setDeleting(null)
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo retirar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  async function handleRestore(faq: Faq) {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.post(`/admin/faqs/${faq.id}/restore`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Pregunta restaurada', variant: 'success' })
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo restaurar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  async function handleMove(faq: Faq, direction: 'up' | 'down') {
    const siblings = siblingsOf(faq)
    const index = siblings.findIndex((entry) => entry.id === faq.id)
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
          '/admin/faqs/order',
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

  return (
    <div className="flex flex-col gap-6">
      {canWrite ? (
        <form
          onSubmit={(event) => void handleCreate(event)}
          noValidate
          className="flex flex-col gap-4 rounded-md border border-border bg-background p-4"
        >
          <h2 className="font-heading text-h3 font-bold text-foreground">Nueva pregunta</h2>
          {formError === null ? null : <Alert variant="error" title={formError} />}
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="question"
              label="Pregunta"
              required
              value={form.question}
              onChange={(event) => setForm((current) => ({ ...current, question: event.target.value }))}
              error={errors.question}
            />
            <TextField
              name="category"
              label="Categoría"
              required
              value={form.category}
              onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
              error={errors.category}
            />
          </div>
          <HtmlEditor
            value={form.answerHtml}
            onChange={(value) => setForm((current) => ({ ...current, answerHtml: value }))}
            label="Respuesta"
            required
            error={errors.answerHtml}
          />
          <Button type="submit" isLoading={working} loadingLabel="Creando">
            Crear pregunta
          </Button>
        </form>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar preguntas frecuentes.
        </Alert>
      )}

      {ordered.length === 0 ? (
        <p className="font-body text-body text-muted">No hay preguntas frecuentes.</p>
      ) : (
        <Table caption="Listado de preguntas frecuentes">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Pregunta</TableHeaderCell>
              <TableHeaderCell>Categoría</TableHeaderCell>
              <TableHeaderCell>Orden</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ordered.map((faq) => {
              const siblings = siblingsOf(faq)
              const index = siblings.findIndex((entry) => entry.id === faq.id)
              return (
                <TableRow key={faq.id}>
                  <TableCell>{faq.question}</TableCell>
                  <TableCell>{faq.category}</TableCell>
                  <TableCell>{faq.position}</TableCell>
                  <TableCell>
                    {faq.deletedAt === null ? (
                      <Badge variant="success">Activa</Badge>
                    ) : (
                      <Badge variant="error">Retirada</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {canWrite ? (
                      <div className="flex flex-wrap gap-2">
                        {faq.deletedAt === null ? (
                          <>
                            <IconActionButton
                              icon={Pencil}
                              label="Editar"
                              variant="tertiary"
                              onClick={() => openEdit(faq)}
                            />
                            <IconActionButton
                              icon={ArrowUp}
                              label="Subir"
                              variant="tertiary"
                              onClick={() => void handleMove(faq, 'up')}
                              disabled={index <= 0 || working}
                            />
                            <IconActionButton
                              icon={ArrowDown}
                              label="Bajar"
                              variant="tertiary"
                              onClick={() => void handleMove(faq, 'down')}
                              disabled={index === siblings.length - 1 || working}
                            />
                            <IconActionButton
                              icon={Archive}
                              label="Retirar"
                              variant="danger"
                              onClick={() => setDeleting(faq)}
                            />
                          </>
                        ) : (
                          <>
                            <IconActionButton
                              icon={ArchiveRestore}
                              label="Restaurar"
                              variant="secondary"
                              onClick={() => void handleRestore(faq)}
                              isLoading={working}
                            />
                            <PermanentDeleteAction
                              path={`/admin/faqs/${faq.id}/permanent`}
                              resourceLabel="pregunta frecuente"
                              confirmText={faq.question}
                              consequences="Se eliminará la pregunta frecuente y se limpiará su entrada de búsqueda."
                              deleted
                              canPurge={canPurge}
                            />
                          </>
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
        title="Editar pregunta"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={working}>
              Cancelar
            </Button>
            <Button type="submit" form="faq-edit" isLoading={working} loadingLabel="Guardando">
              Guardar
            </Button>
          </>
        }
      >
        <form
          id="faq-edit"
          onSubmit={(event) => void handleUpdate(event)}
          noValidate
          className="flex flex-col gap-4"
        >
          <TextField
            name="edit-question"
            label="Pregunta"
            required
            value={editForm.question}
            onChange={(event) => setEditForm((current) => ({ ...current, question: event.target.value }))}
            error={editErrors.question}
          />
          <TextField
            name="edit-category"
            label="Categoría"
            required
            value={editForm.category}
            onChange={(event) => setEditForm((current) => ({ ...current, category: event.target.value }))}
            error={editErrors.category}
          />
          <HtmlEditor
            value={editForm.answerHtml}
            onChange={(value) => setEditForm((current) => ({ ...current, answerHtml: value }))}
            label="Respuesta"
            required
            error={editErrors.answerHtml}
          />
        </form>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title="Retirar pregunta"
        description="La pregunta dejará de mostrarse en el portal. Podrás restaurarla después."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
