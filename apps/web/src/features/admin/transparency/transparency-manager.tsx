'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Archive, ArrowDown, ArrowUp, Pencil, Plus } from 'lucide-react'
import { z } from 'zod'
import {
  createTransparencyItemSchema,
  transparencyActiveContentResponseSchema,
  transparencyItemResponseSchema,
  transparencySectionResponseSchema,
  updateTransparencySectionSchema,
  type TransparencyActiveContent,
  type TransparencyContentType,
  type TransparencyItem,
  type TransparencySection,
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

type ItemFields = {
  sectionId: string
  contentType: TransparencyContentType
  contentId: string
}

const ACTIVE_CONTENT_STATUS_LABELS: Record<TransparencyActiveContent['status'], string> = {
  draft: 'Borrador',
  scheduled: 'Programado',
  published: 'Publicado',
}

function sectionFields(section: TransparencySection): SectionFields {
  return {
    name: section.name,
    description: section.description ?? '',
    notApplicable: section.notApplicable,
    justification: section.justification ?? '',
  }
}

function itemFields(sectionId: string): ItemFields {
  return { sectionId, contentType: 'page', contentId: '' }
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
  const [creating, setCreating] = useState<ItemFields | null>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<TransparencyActiveContent[]>([])
  const [searching, setSearching] = useState(false)
  const [searchPerformed, setSearchPerformed] = useState(false)
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({})
  const [itemFormError, setItemFormError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<TransparencyItem | null>(null)

  const ordered = [...sections].sort((left, right) => left.position - right.position)

  function itemsFor(sectionId: string): TransparencyItem[] {
    return items
      .filter((item) => item.sectionId === sectionId)
      .sort((left, right) => left.position - right.position)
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

  function openCreate(sectionId: string) {
    setCreating(itemFields(sectionId))
    setQuery('')
    setResults([])
    setSearchPerformed(false)
    setItemErrors({})
    setItemFormError(null)
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (creating === null) return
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

    const parsed = createTransparencyItemSchema.safeParse(creating)
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === 'string') next[key] = issue.message
      }
      if (creating.contentId.length === 0) next.contentId = 'Selecciona un contenido.'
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
      toast({ title: 'Ítem agregado a Transparencia', variant: 'success' })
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

  async function handleMove(item: TransparencyItem, direction: 'up' | 'down') {
    const group = itemsFor(item.sectionId)
    const reordered = moveItem(group, item.id, direction)
    if (reordered === null) return
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.put(
          '/admin/transparency/items/order',
          { items: positionsFor(reordered) },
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

  return (
    <div className="flex flex-col gap-6">
      {canWrite ? (
        <Alert variant="info" title="Las secciones de Transparencia son estructurales">
          Las diez secciones legales no se pueden eliminar. Puedes editar sus datos, marcarlas como
          “no aplica” con justificación y gestionar sus ítems.
        </Alert>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar la cobertura de Transparencia.
        </Alert>
      )}

      <div className="flex flex-col gap-6">
        {ordered.map((section) => {
          const sectionItems = itemsFor(section.id)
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
                    ) : sectionItems.length === 0 ? (
                      <Badge variant="warning">Sin ítems</Badge>
                    ) : (
                      <Badge variant="success">{sectionItems.length} ítems</Badge>
                    )}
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
                      label="Agregar ítem"
                      variant="primary"
                      onClick={() => openCreate(section.id)}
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

              {sectionItems.length === 0 ? (
                <EmptyState
                  headingLevel={3}
                  title="Sección sin ítems"
                  description={
                    section.notApplicable
                      ? 'La sección está marcada como no aplica.'
                      : 'Asocia contenido publicado para completar la cobertura.'
                  }
                />
              ) : (
                <Table caption={`Ítems de ${section.name}`}>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Contenido</TableHeaderCell>
                      <TableHeaderCell>Tipo</TableHeaderCell>
                      <TableHeaderCell>Orden</TableHeaderCell>
                      {canWrite ? <TableHeaderCell>Acciones</TableHeaderCell> : null}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sectionItems.map((item, index) => (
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
                        <TableCell>{TRANSPARENCY_CONTENT_LABELS[item.contentType]}</TableCell>
                        <TableCell>{item.position}</TableCell>
                        {canWrite ? (
                          <TableCell>
                            <div className="flex flex-wrap gap-2">
                              <IconActionButton
                                icon={ArrowUp}
                                label="Subir"
                                variant="tertiary"
                                disabled={index === 0 || working}
                                onClick={() => void handleMove(item, 'up')}
                              />
                              <IconActionButton
                                icon={ArrowDown}
                                label="Bajar"
                                variant="tertiary"
                                disabled={index === sectionItems.length - 1 || working}
                                onClick={() => void handleMove(item, 'down')}
                              />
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
        open={creating !== null}
        onClose={() => setCreating(null)}
        title="Agregar ítem a Transparencia"
        description="Busca contenido publicado y asócialo a la sección."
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
              name="item-section"
              label="Sección"
              value={creating.sectionId}
              onChange={(event) =>
                setCreating((current) =>
                  current === null ? null : { ...current, sectionId: event.target.value },
                )
              }
              error={itemErrors.sectionId}
            >
              {ordered.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.position}. {section.name}
                </option>
              ))}
            </Select>
            <Select
              name="item-contentType"
              label="Tipo de contenido"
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
            <form onSubmit={(event) => void handleSearch(event)} className="flex items-end gap-3">
              <div className="min-w-0 flex-1">
                <TextField
                  name="item-query"
                  label="Buscar contenido"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Título del contenido"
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
                No se encontró contenido activo de este tipo.
              </p>
            ) : null}

            {results.length === 0 ? null : (
              <RadioGroup legend="Contenido encontrado" required>
                {results.map((result) => (
                  <Radio
                    key={`${result.contentType}-${result.contentId}`}
                    name="item-contentId"
                    label={result.title}
                    description={`${TRANSPARENCY_CONTENT_LABELS[result.contentType] ?? result.contentType} · ${ACTIVE_CONTENT_STATUS_LABELS[result.status]}${
                      result.contentPublishedAt === null
                        ? ''
                        : ` · ${formatDate(result.contentPublishedAt)}`
                    }`}
                    value={result.contentId}
                    checked={creating.contentId === result.contentId}
                    onChange={() =>
                      setCreating((current) =>
                        current === null ? null : { ...current, contentId: result.contentId },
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
                Puedes asociar contenido en borrador, programado o publicado. El contenido que aún
                no está publicado se verá en el portal cuando se publique.
              </p>
            </form>
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title="Retirar ítem de Transparencia"
        description="El contenido seguirá existiendo en su módulo, pero dejará de aparecer en esta sección."
        confirmLabel="Retirar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
