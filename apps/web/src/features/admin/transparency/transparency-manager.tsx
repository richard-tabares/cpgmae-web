'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Archive, ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { z } from 'zod'
import {
  createTransparencyItemSchema,
  createTransparencySubsectionSchema,
  transparencyActiveContentResponseSchema,
  transparencyItemResponseSchema,
  transparencySectionResponseSchema,
  transparencySubsectionResponseSchema,
  updateTransparencySectionSchema,
  updateTransparencySubsectionSchema,
  type TransparencyActiveContent,
  type TransparencyContentType,
  type TransparencyItem,
  type TransparencySection,
  type TransparencySubsection,
} from '@cpgmae/contracts/mission'
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Radio,
  RadioGroup,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Textarea,
  TextField,
  useToast,
} from '@/components/ui'
import { IconActionButton } from '@/components/admin/icon-action'
import { adminMutate, adminMutateVoid } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { createBrowserApi } from '@/lib/api/client'
import { toUserMessage } from '@/lib/api/errors'
import { formatDate } from '@/lib/dates'
import { TRANSPARENCY_CONTENT_LABELS, TRANSPARENCY_CONTENT_TYPES } from './options'
import { moveItem, positionsFor } from './reorder'

type SectionFields = {
  name: string
  description: string
  notApplicable: boolean
  justification: string
}

type SubsectionFields = {
  name: string
  description: string
}

type ItemFields = {
  subsectionId: string
  contentType: TransparencyContentType
  contentId: string
  title: string
  url: string
  summary: string
}

type SubsectionDialogState =
  | { mode: 'create'; sectionId: string }
  | { mode: 'edit'; subsection: TransparencySubsection }

const ACTIVE_CONTENT_STATUS_LABELS: Record<TransparencyActiveContent['status'], string> = {
  draft: 'Borrador',
  scheduled: 'Programado',
  published: 'Publicado',
  public: 'Público',
  private: 'Privado',
}

function sectionFields(section: TransparencySection): SectionFields {
  return {
    name: section.name,
    description: section.description ?? '',
    notApplicable: section.notApplicable,
    justification: section.justification ?? '',
  }
}

function itemFields(subsectionId: string): ItemFields {
  return {
    subsectionId,
    contentType: 'media',
    contentId: '',
    title: '',
    url: '',
    summary: '',
  }
}

export function TransparencyManager({
  sections,
  items,
  canWrite,
}: {
  sections: TransparencySection[]
  items: TransparencyItem[]
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [working, setWorking] = useState(false)
  const [editing, setEditing] = useState<TransparencySection | null>(null)
  const [editForm, setEditForm] = useState<SectionFields>({
    name: '',
    description: '',
    notApplicable: false,
    justification: '',
  })
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [editFormError, setEditFormError] = useState<string | null>(null)
  const [subsectionDialog, setSubsectionDialog] = useState<SubsectionDialogState | null>(null)
  const [subsectionForm, setSubsectionForm] = useState<SubsectionFields>({
    name: '',
    description: '',
  })
  const [subsectionErrors, setSubsectionErrors] = useState<Record<string, string>>({})
  const [subsectionFormError, setSubsectionFormError] = useState<string | null>(null)
  const [deletingSubsection, setDeletingSubsection] = useState<TransparencySubsection | null>(
    null,
  )
  const [creating, setCreating] = useState<ItemFields | null>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<TransparencyActiveContent[]>([])
  const [searching, setSearching] = useState(false)
  const [searchPerformed, setSearchPerformed] = useState(false)
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({})
  const [itemFormError, setItemFormError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<TransparencyItem | null>(null)

  const ordered = [...sections].sort((left, right) => left.position - right.position)

  function subsectionsFor(section: TransparencySection): TransparencySubsection[] {
    return [...section.subsections].sort((left, right) => left.position - right.position)
  }

  function itemsFor(subsectionId: string): TransparencyItem[] {
    return items
      .filter((item) => item.subsectionId === subsectionId)
      .sort((left, right) => left.position - right.position)
  }

  function availableSubsections(): TransparencySubsection[] {
    return ordered
      .flatMap((section) => subsectionsFor(section))
      .filter((subsection) => itemsFor(subsection.id).length === 0)
  }

  function openEdit(section: TransparencySection) {
    setEditing(section)
    setEditForm(sectionFields(section))
    setEditErrors({})
    setEditFormError(null)
  }

  async function handleSectionUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (editing === null) return
    setEditErrors({})
    setEditFormError(null)

    const justification = editForm.justification.trim()
    if (editForm.notApplicable && justification.length === 0) {
      setEditErrors({ justification: 'La justificación es obligatoria cuando no aplica.' })
      return
    }

    const parsed = updateTransparencySectionSchema.safeParse({
      name: editForm.name.trim(),
      description: editForm.description.trim().length === 0 ? null : editForm.description.trim(),
      notApplicable: editForm.notApplicable,
      justification: editForm.notApplicable ? justification : null,
    })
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
          `/admin/transparency/sections/${editing.id}`,
          parsed.data,
          transparencySectionResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Sección actualizada', variant: 'success' })
      setEditing(null)
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setEditErrors(fieldErrors)
      else setEditFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setWorking(false)
    }
  }

  function openCreateSubsection(sectionId: string) {
    setSubsectionDialog({ mode: 'create', sectionId })
    setSubsectionForm({ name: '', description: '' })
    setSubsectionErrors({})
    setSubsectionFormError(null)
  }

  function openEditSubsection(subsection: TransparencySubsection) {
    setSubsectionDialog({ mode: 'edit', subsection })
    setSubsectionForm({
      name: subsection.name,
      description: subsection.description ?? '',
    })
    setSubsectionErrors({})
    setSubsectionFormError(null)
  }

  async function handleSubsectionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (subsectionDialog === null) return
    setSubsectionErrors({})
    setSubsectionFormError(null)

    const description =
      subsectionForm.description.trim().length === 0 ? null : subsectionForm.description.trim()
    const payload = { name: subsectionForm.name.trim(), description }

    if (subsectionDialog.mode === 'create') {
      const parsed = createTransparencySubsectionSchema.safeParse(payload)
      if (!parsed.success) {
        const next: Record<string, string> = {}
        for (const issue of parsed.error.issues) {
          const key = issue.path[0]
          if (typeof key === 'string') next[key] = issue.message
        }
        setSubsectionErrors(next)
        return
      }
      try {
        setWorking(true)
        await adminMutate((api, headers) =>
          api.post(
            `/admin/transparency/sections/${subsectionDialog.sectionId}/subsections`,
            parsed.data,
            transparencySubsectionResponseSchema,
            { headers },
          ),
        )
        toast({ title: 'Subsección creada', variant: 'success' })
        setSubsectionDialog(null)
        router.refresh()
      } catch (error) {
        const fieldErrors = getFieldErrors(error)
        if (Object.keys(fieldErrors).length > 0) setSubsectionErrors(fieldErrors)
        else setSubsectionFormError(getFormError(error) ?? toUserMessage(error))
      } finally {
        setWorking(false)
      }
      return
    }

    const parsed = updateTransparencySubsectionSchema.safeParse(payload)
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === 'string') next[key] = issue.message
      }
      setSubsectionErrors(next)
      return
    }
    try {
      setWorking(true)
      await adminMutate((api, headers) =>
        api.patch(
          `/admin/transparency/subsections/${subsectionDialog.subsection.id}`,
          parsed.data,
          transparencySubsectionResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Subsección actualizada', variant: 'success' })
      setSubsectionDialog(null)
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setSubsectionErrors(fieldErrors)
      else setSubsectionFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setWorking(false)
    }
  }

  async function handleDeleteSubsection() {
    if (deletingSubsection === null) return
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/transparency/subsections/${deletingSubsection.id}`, z.unknown(), {
          headers,
        }),
      )
      toast({ title: 'Subsección eliminada', variant: 'success' })
      setDeletingSubsection(null)
      router.refresh()
    } catch (error) {
      toast({
        title: 'No se pudo eliminar la subsección',
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(false)
    }
  }

  async function handleMoveSubsection(
    subsection: TransparencySubsection,
    direction: 'up' | 'down',
  ) {
    const section = ordered.find((item) => item.id === subsection.sectionId)
    if (section === undefined) return
    const group = subsectionsFor(section)
    const reordered = moveItem(group, subsection.id, direction)
    if (reordered === null) return
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.put(
          '/admin/transparency/subsections/order',
          { items: positionsFor(reordered) },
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

  function openCreate(subsectionId: string) {
    setCreating(itemFields(subsectionId))
    setQuery('')
    setResults([])
    setSearchPerformed(false)
    setItemErrors({})
    setItemFormError(null)
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (creating === null || creating.contentType === 'link') return
    setSearching(true)
    setItemFormError(null)
    setItemErrors({})
    try {
      const api = createBrowserApi()
      const response = await api.get(
        '/admin/transparency/content',
        transparencyActiveContentResponseSchema,
        {
          query: {
            contentType: creating.contentType,
            q: query.trim().length === 0 ? undefined : query.trim(),
          },
        },
      )
      setResults(response?.data.items ?? [])
      setSearchPerformed(true)
      setCreating((current) => (current === null ? null : { ...current, contentId: '' }))
    } catch (error) {
      setItemFormError(toUserMessage(error))
    } finally {
      setSearching(false)
    }
  }

  async function handleCreateItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (creating === null) return
    setItemErrors({})
    setItemFormError(null)

    if (creating.contentType === 'link') {
      if (creating.title.trim().length === 0) {
        setItemErrors({ title: 'Ingresa un título.' })
        return
      }
      if (creating.url.trim().length === 0) {
        setItemErrors({ url: 'Ingresa una URL.' })
        return
      }
    }

    const payload =
      creating.contentType === 'link'
        ? {
            subsectionId: creating.subsectionId,
            contentType: 'link' as const,
            title: creating.title.trim(),
            url: creating.url.trim(),
            ...(creating.summary.trim().length === 0
              ? {}
              : { summary: creating.summary.trim() }),
          }
        : {
            subsectionId: creating.subsectionId,
            contentType: creating.contentType,
            contentId: creating.contentId,
          }

    const parsed = createTransparencyItemSchema.safeParse(payload)
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === 'string') next[key] = issue.message
      }
      if (creating.contentType !== 'link' && creating.contentId.length === 0) {
        next.contentId = 'Selecciona un contenido.'
      }
      setItemErrors(next)
      return
    }

    try {
      setWorking(true)
      await adminMutate((api, headers) =>
        api.post('/admin/transparency/items', parsed.data, transparencyItemResponseSchema, {
          headers,
        }),
      )
      toast({ title: 'Ítem agregado a la subsección', variant: 'success' })
      setCreating(null)
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setItemErrors(fieldErrors)
      else setItemFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setWorking(false)
    }
  }

  async function handleDelete() {
    if (deleting === null) return
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/transparency/items/${deleting.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Ítem retirado', variant: 'success' })
      setDeleting(null)
      router.refresh()
    } catch (error) {
      toast({ title: 'No se pudo retirar', description: toUserMessage(error), variant: 'error' })
    } finally {
      setWorking(false)
    }
  }

  const subsectionDialogTitle =
    subsectionDialog?.mode === 'edit'
      ? 'Editar subsección de Transparencia'
      : 'Agregar subsección de Transparencia'

  return (
    <div className="flex flex-col gap-6">
      {canWrite ? (
        <Alert variant="info" title="Las secciones de Transparencia son estructurales">
          Las diez secciones legales no se pueden eliminar. Puedes editar sus datos, marcarlas como
          “no aplica” con justificación y gestionar sus subsecciones e ítems.
        </Alert>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar la cobertura de Transparencia.
        </Alert>
      )}

      <div className="flex flex-col gap-6">
        {ordered.map((section) => {
          const sectionSubsections = subsectionsFor(section)
          return (
            <article
              key={section.id}
              id={`seccion-${section.code}`}
              className="flex scroll-mt-24 flex-col gap-4 rounded-md border border-border bg-background p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">Sección {section.position}</Badge>
                    {section.notApplicable ? (
                      <Badge variant="info">No aplica</Badge>
                    ) : section.itemCount === 0 ? (
                      <Badge variant="warning">Sin ítems</Badge>
                    ) : (
                      <Badge variant="success">{section.itemCount} ítems</Badge>
                    )}
                    <Badge variant="neutral">
                      {sectionSubsections.length}{' '}
                      {sectionSubsections.length === 1 ? 'subsección' : 'subsecciones'}
                    </Badge>
                    {section.isMandatory ? <Badge variant="neutral">Obligatoria</Badge> : null}
                  </div>
                  <h2 className="font-heading text-h2 font-bold text-foreground">{section.name}</h2>
                  <p className="font-body text-body text-muted">
                    {section.description ?? 'Sin descripción.'}
                  </p>
                  {section.legalBasis === null ? null : (
                    <p className="font-body text-body text-muted">
                      Base legal: {section.legalBasis}
                    </p>
                  )}
                </div>
                {canWrite ? (
                  <div className="flex flex-wrap gap-2">
                    <IconActionButton
                      icon={Pencil}
                      label="Editar sección"
                      variant="secondary"
                      onClick={() => openEdit(section)}
                    />
                    <IconActionButton
                      icon={Plus}
                      label="Agregar subsección"
                      variant="primary"
                      onClick={() => openCreateSubsection(section.id)}
                    />
                  </div>
                ) : null}
              </div>

              {section.notApplicable ? (
                <Alert
                  variant={
                    section.justification === null || section.justification.trim().length === 0
                      ? 'warning'
                      : 'info'
                  }
                  title={
                    section.justification === null || section.justification.trim().length === 0
                      ? 'Falta la justificación de no aplica'
                      : 'Justificación de no aplica'
                  }
                >
                  {section.justification ?? 'Registra el motivo por el cual la sección no aplica.'}
                </Alert>
              ) : null}

              {sectionSubsections.length === 0 ? (
                <EmptyState
                  headingLevel={3}
                  title="Sección sin subsecciones"
                  description={
                    section.notApplicable
                      ? 'La sección está marcada como no aplica.'
                      : 'Agrega una subsección para empezar a organizar los ítems.'
                  }
                />
              ) : (
                <div className="flex flex-col gap-4">
                  {sectionSubsections.map((subsection, subsectionIndex) => {
                    const subsectionItems = itemsFor(subsection.id)
                    return (
                      <section
                        key={subsection.id}
                        aria-label={`Subsección ${subsection.name}`}
                        className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-col gap-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="neutral">
                                Subsección {subsection.position + 1}
                              </Badge>
                              {subsectionItems.length === 0 ? (
                                <Badge variant="warning">Sin ítems</Badge>
                              ) : (
                                <Badge variant="success">{subsectionItems.length} ítems</Badge>
                              )}
                            </div>
                            <h3 className="font-heading text-h3 font-bold text-foreground">
                              {subsection.name}
                            </h3>
                            {subsection.description === null ? null : (
                              <p className="font-body text-body text-muted">
                                {subsection.description}
                              </p>
                            )}
                          </div>
                          {canWrite ? (
                            <div className="flex flex-wrap gap-2">
                              <IconActionButton
                                icon={Pencil}
                                label="Editar subsección"
                                variant="secondary"
                                onClick={() => openEditSubsection(subsection)}
                              />
                              {subsectionItems.length === 0 ? (
                                <IconActionButton
                                  icon={Plus}
                                  label="Agregar ítem"
                                  variant="primary"
                                  onClick={() => openCreate(subsection.id)}
                                />
                              ) : null}
                              <IconActionButton
                                icon={ArrowUp}
                                label="Subir subsección"
                                variant="tertiary"
                                disabled={subsectionIndex === 0 || working}
                                onClick={() => void handleMoveSubsection(subsection, 'up')}
                              />
                              <IconActionButton
                                icon={ArrowDown}
                                label="Bajar subsección"
                                variant="tertiary"
                                disabled={
                                  subsectionIndex === sectionSubsections.length - 1 || working
                                }
                                onClick={() => void handleMoveSubsection(subsection, 'down')}
                              />
                              <IconActionButton
                                icon={Trash2}
                                label="Eliminar subsección"
                                variant="danger"
                                onClick={() => setDeletingSubsection(subsection)}
                              />
                            </div>
                          ) : null}
                        </div>

                        {subsectionItems.length === 0 ? (
                          <EmptyState
                            headingLevel={4}
                            title="Subsección sin ítems"
                            description={
                              section.notApplicable
                                ? 'La sección está marcada como no aplica.'
                                : 'Asocia contenido, medios de Medios o enlaces para completar la subsección.'
                            }
                          />
                        ) : (
                          <Table caption={`Ítems de ${subsection.name}`}>
                            <TableHead>
                              <TableRow>
                                <TableHeaderCell>Contenido</TableHeaderCell>
                                <TableHeaderCell>Tipo</TableHeaderCell>
                                {canWrite ? <TableHeaderCell>Acciones</TableHeaderCell> : null}
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {subsectionItems.map((item) => (
                                <TableRow key={item.id}>
                                  <TableCell>
                                    <Link
                                      href={item.contentUrl}
                                      className="font-semibold text-link hover:underline focus-visible:focus-ring"
                                    >
                                      {item.contentTitle}
                                    </Link>
                                    <span className="block text-muted">
                                      {item.contentPublishedAt === null
                                        ? 'Sin fecha de publicación'
                                        : formatDate(item.contentPublishedAt)}
                                    </span>
                                  </TableCell>
                                  <TableCell>
                                    {TRANSPARENCY_CONTENT_LABELS[item.contentType]}
                                  </TableCell>
                                  {canWrite ? (
                                    <TableCell>
                                      <div className="flex flex-wrap gap-2">
                                        <IconActionButton
                                          icon={Archive}
                                          label="Retirar"
                                          variant="danger"
                                          onClick={() => setDeleting(item)}
                                        />
                                      </div>
                                    </TableCell>
                                  ) : null}
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        )}
                      </section>
                    )
                  })}
                </div>
              )}
            </article>
          )
        })}
      </div>

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Editar sección de Transparencia"
        description={editing === null ? undefined : editing.code}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={working}>
              Cancelar
            </Button>
            <Button type="submit" form="transparency-section-edit" isLoading={working}>
              Guardar
            </Button>
          </>
        }
      >
        <form
          id="transparency-section-edit"
          onSubmit={(event) => void handleSectionUpdate(event)}
          noValidate
          className="flex flex-col gap-4"
        >
          {editFormError === null ? null : <Alert variant="error" title={editFormError} />}
          <TextField
            name="section-name"
            label="Nombre"
            required
            value={editForm.name}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, name: event.target.value }))
            }
            error={editErrors.name}
          />
          <Textarea
            name="section-description"
            label="Descripción"
            value={editForm.description}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, description: event.target.value }))
            }
            error={editErrors.description}
          />
          <Checkbox
            name="section-notApplicable"
            label="Marcar como no aplica"
            checked={editForm.notApplicable}
            onChange={(event) =>
              setEditForm((current) => ({ ...current, notApplicable: event.target.checked }))
            }
          />
          {editForm.notApplicable ? (
            <Textarea
              name="section-justification"
              label="Justificación"
              required
              value={editForm.justification}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, justification: event.target.value }))
              }
              error={editErrors.justification}
            />
          ) : null}
        </form>
      </Dialog>

      <Dialog
        open={subsectionDialog !== null}
        onClose={() => setSubsectionDialog(null)}
        title={subsectionDialogTitle}
        description="Las subsecciones organizan los ítems dentro de la sección general."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSubsectionDialog(null)} disabled={working}>
              Cancelar
            </Button>
            <Button type="submit" form="transparency-subsection-form" isLoading={working}>
              Guardar subsección
            </Button>
          </>
        }
      >
        <form
          id="transparency-subsection-form"
          onSubmit={(event) => void handleSubsectionSubmit(event)}
          noValidate
          className="flex flex-col gap-4"
        >
          {subsectionFormError === null ? null : (
            <Alert variant="error" title={subsectionFormError} />
          )}
          <TextField
            name="subsection-name"
            label="Nombre de la subsección"
            required
            value={subsectionForm.name}
            onChange={(event) =>
              setSubsectionForm((current) => ({ ...current, name: event.target.value }))
            }
            error={subsectionErrors.name}
          />
          <Textarea
            name="subsection-description"
            label="Descripción"
            value={subsectionForm.description}
            onChange={(event) =>
              setSubsectionForm((current) => ({ ...current, description: event.target.value }))
            }
            error={subsectionErrors.description}
          />
        </form>
      </Dialog>

      <Dialog
        open={creating !== null}
        onClose={() => setCreating(null)}
        title="Agregar ítem a la subsección"
        description="Asocia contenido del portal, un medio de Medios o un enlace."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(null)} disabled={working}>
              Cancelar
            </Button>
            <Button type="submit" form="transparency-item-create" isLoading={working}>
              Agregar ítem
            </Button>
          </>
        }
      >
        {creating === null ? null : (
          <div className="flex flex-col gap-4">
            {itemFormError === null ? null : <Alert variant="error" title={itemFormError} />}
            <Select
              name="item-subsection"
              label="Subsección"
              value={creating.subsectionId}
              onChange={(event) =>
                setCreating((current) =>
                  current === null ? null : { ...current, subsectionId: event.target.value },
                )
              }
              error={itemErrors.subsectionId}
            >
              {availableSubsections().map((subsection) => {
                const section = ordered.find((item) => item.id === subsection.sectionId)
                return (
                  <option key={subsection.id} value={subsection.id}>
                    {section?.position}. {section?.name} → {subsection.name}
                  </option>
                )
              })}
            </Select>
            <Select
              name="item-contentType"
              label="Tipo de ítem"
              value={creating.contentType}
              onChange={(event) => {
                setCreating((current) =>
                  current === null
                    ? null
                    : {
                        ...current,
                        contentType: event.target.value as TransparencyContentType,
                        contentId: '',
                      },
                )
                setResults([])
                setSearchPerformed(false)
                setItemErrors({})
              }}
            >
              {TRANSPARENCY_CONTENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {TRANSPARENCY_CONTENT_LABELS[type]}
                </option>
              ))}
            </Select>

            {creating.contentType === 'link' ? (
              <div className="flex flex-col gap-4">
                <TextField
                  name="item-link-title"
                  label="Título"
                  required
                  value={creating.title}
                  onChange={(event) =>
                    setCreating((current) =>
                      current === null ? null : { ...current, title: event.target.value },
                    )
                  }
                  error={itemErrors.title}
                />
                <TextField
                  name="item-link-url"
                  label="URL"
                  required
                  description="Usa https://... para un enlace externo o /ruta para uno interno."
                  value={creating.url}
                  onChange={(event) =>
                    setCreating((current) =>
                      current === null ? null : { ...current, url: event.target.value },
                    )
                  }
                  error={itemErrors.url}
                />
                <Textarea
                  name="item-link-summary"
                  label="Descripción"
                  value={creating.summary}
                  onChange={(event) =>
                    setCreating((current) =>
                      current === null ? null : { ...current, summary: event.target.value },
                    )
                  }
                  error={itemErrors.summary}
                />
              </div>
            ) : (
              <>
                <form
                  onSubmit={(event) => void handleSearch(event)}
                  className="flex items-end gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <TextField
                      name="item-query"
                      label={
                        creating.contentType === 'media'
                          ? 'Buscar medio'
                          : 'Buscar contenido'
                      }
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder={
                        creating.contentType === 'media'
                          ? 'Nombre o título del archivo'
                          : 'Título del contenido'
                      }
                    />
                  </div>
                  <Button type="submit" variant="secondary" isLoading={searching}>
                    Buscar
                  </Button>
                </form>

                {itemErrors.contentId === undefined ? null : (
                  <Alert variant="error" title={itemErrors.contentId} />
                )}

                {searchPerformed && results.length === 0 ? (
                  <p className="font-body text-body text-muted">
                    {creating.contentType === 'media'
                      ? 'No se encontraron medios disponibles.'
                      : 'No se encontró contenido activo de este tipo.'}
                  </p>
                ) : null}

                {results.length === 0 ? null : (
                  <RadioGroup legend="Resultados" required>
                    {results.map((result) => (
                      <Radio
                        key={`${result.contentType}-${result.contentId}`}
                        name="item-contentId"
                        label={result.title}
                        description={`${result.detail ?? TRANSPARENCY_CONTENT_LABELS[result.contentType] ?? result.contentType} · ${ACTIVE_CONTENT_STATUS_LABELS[result.status]}${
                          result.contentPublishedAt === null
                            ? ''
                            : ` · ${formatDate(result.contentPublishedAt)}`
                        }`}
                        value={result.contentId}
                        checked={creating.contentId === result.contentId}
                        onChange={() =>
                          setCreating((current) =>
                            current === null
                              ? null
                              : { ...current, contentId: result.contentId },
                          )
                        }
                      />
                    ))}
                  </RadioGroup>
                )}

                <form
                  id="transparency-item-create"
                  onSubmit={(event) => void handleCreateItem(event)}
                  noValidate
                >
                  <p className="font-body text-body text-muted">
                    Los medios privados o eliminados y el contenido no publicado no se mostrarán en
                    el portal público.
                  </p>
                </form>
              </>
            )}
            {creating.contentType === 'link' ? (
              <form
                id="transparency-item-create"
                onSubmit={(event) => void handleCreateItem(event)}
                noValidate
              />
            ) : null}
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={deletingSubsection !== null}
        title="Eliminar subsección de Transparencia"
        description="Se eliminarán las asociaciones de los ítems de esta subsección. Los contenidos y medios permanecerán disponibles."
        confirmLabel="Eliminar subsección"
        isLoading={working}
        onConfirm={() => void handleDeleteSubsection()}
        onCancel={() => setDeletingSubsection(null)}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Retirar ítem de Transparencia"
        description="El contenido seguirá existiendo en su módulo, pero dejará de aparecer en esta subsección."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
