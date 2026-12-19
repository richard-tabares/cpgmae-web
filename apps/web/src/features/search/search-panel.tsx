'use client'

import Link from 'next/link'
import { Search, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import {
  useEffect,
  useId,
  useRef,
  type FormEvent,
  type MouseEvent,
  type RefObject,
} from 'react'
import {
  SEARCH_SECTION_NAMES,
  type SearchContentType,
  type SearchResponse,
} from '@cpgmae/contracts/search'
import { SearchHighlight } from '@/components/content/search-highlight'
import { Alert } from '@/components/ui/alert'
import { EmptyState } from '@/components/ui/empty-state'
import { Icon } from '@/components/ui/icon'
import { LoadingState } from '@/components/ui/loading-state'
import { MOTION_DURATION, MOTION_EASING } from '@/lib/design-tokens/tokens.generated'
import { formatDate } from '@/lib/dates'
import type { SearchFormField, SearchFormValues } from './search-query'
import type { SearchSession } from './use-search-session'

const TYPE_LABELS: Record<SearchContentType, string> = {
  page: 'Página',
  news: 'Noticia',
  document: 'Documento',
  event: 'Evento',
  norm: 'Norma',
  norm_comment: 'Comentario de norma',
  contract: 'Contrato',
  project: 'Proyecto',
  plan: 'Plan',
  report: 'Informe',
  dataset: 'Conjunto de datos',
  faq: 'Pregunta frecuente',
  gallery: 'Galería',
  budget: 'Presupuesto',
}

const controlClass =
  'min-h-11 w-full rounded-md border border-border-control bg-background px-3 py-2 font-body text-body font-normal text-foreground focus-visible:focus-ring'

const actionButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse disabled:cursor-not-allowed disabled:opacity-60'

const paginationButtonClass =
  'min-h-11 rounded-md px-3 py-2 font-body text-body font-semibold text-link hover:underline focus-visible:focus-ring disabled:cursor-not-allowed disabled:text-muted disabled:no-underline disabled:opacity-60'

function typeLabel(value: string): string {
  return value in TYPE_LABELS ? TYPE_LABELS[value as SearchContentType] : value
}

function sectionLabel(code: string): string {
  return SEARCH_SECTION_NAMES[code as keyof typeof SEARCH_SECTION_NAMES] ?? code
}

type FilterOption = { value: string; label: string }

function typeOptions(values: SearchFormValues, response: SearchResponse | null): FilterOption[] {
  const options: FilterOption[] = (response?.data.facets.type ?? []).map((facet) => ({
    value: facet.value,
    label: `${typeLabel(facet.value)} (${facet.count})`,
  }))
  if (values.type.length > 0 && !options.some((option) => option.value === values.type)) {
    options.unshift({ value: values.type, label: typeLabel(values.type) })
  }
  return options
}

function sectionOptions(
  values: SearchFormValues,
  response: SearchResponse | null,
): FilterOption[] {
  const options: FilterOption[] = (response?.data.facets.section ?? []).map((facet) => ({
    value: facet.code,
    label: `${facet.name} (${facet.count})`,
  }))
  if (values.section.length > 0 && !options.some((option) => option.value === values.section)) {
    options.unshift({ value: values.section, label: sectionLabel(values.section) })
  }
  return options
}

function FieldError({
  id,
  field,
  errors,
}: {
  id: string
  field: SearchFormField
  errors: Partial<Record<SearchFormField, string>>
}) {
  const message = errors[field]
  if (message === undefined) return null
  return (
    <p id={id} role="alert" className="font-body text-sm text-error">
      {message}
    </p>
  )
}

function SearchResults({
  response,
  resultsRef,
  onClose,
  onPageChange,
}: {
  response: SearchResponse
  resultsRef: RefObject<HTMLDivElement | null>
  onClose: () => void
  onPageChange: (page: number) => void
}) {
  const items = response.data.items

  if (items.length === 0) {
    return (
      <EmptyState
        headingLevel={3}
        title="No se encontraron resultados"
        description="Prueba con otras palabras o limpia los filtros."
      />
    )
  }

  return (
    <div ref={resultsRef} className="flex flex-col gap-4">
      <p className="font-body text-body text-muted" aria-live="polite">
        {response.meta.total} resultados encontrados.
      </p>
      <ul className="flex flex-col gap-4">
        {items.map((item) => (
          <li
            key={`${item.type}-${item.id}`}
            className="rounded-md border border-border bg-background p-4"
          >
            <p className="font-body text-body text-muted">
              {item.type} · {item.section?.name ?? 'Sin sección'} · {formatDate(item.publishedAt)}
            </p>
            <h3 className="font-heading text-h3 font-bold text-foreground">
              <Link
                href={item.url}
                onClick={onClose}
                className="hover:underline focus-visible:focus-ring"
              >
                {item.title}
              </Link>
            </h3>
            {item.summary === null ? null : (
              <p className="font-body text-body text-muted">{item.summary}</p>
            )}
            {item.highlight.length === 0 ? null : (
              <p className="font-body text-body text-foreground">
                <SearchHighlight text={item.highlight} />
              </p>
            )}
          </li>
        ))}
      </ul>
      {response.meta.totalPages > 1 ? (
        <nav aria-label="Paginación de búsqueda" className="flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={response.meta.page <= 1}
            onClick={() => onPageChange(response.meta.page - 1)}
            className={paginationButtonClass}
          >
            Anterior
          </button>
          <span className="font-body text-body text-muted">
            Página {response.meta.page} de {response.meta.totalPages}
          </span>
          <button
            type="button"
            disabled={response.meta.page >= response.meta.totalPages}
            onClick={() => onPageChange(response.meta.page + 1)}
            className={paginationButtonClass}
          >
            Siguiente
          </button>
        </nav>
      ) : null}
    </div>
  )
}

export type SearchPanelProps = {
  open: boolean
  onClose: () => void
  session: SearchSession
  triggerRef: RefObject<HTMLButtonElement | null>
}

export function SearchPanel({ open, onClose, session, triggerRef }: SearchPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const previousOpenRef = useRef(false)
  const reduceMotion = useReducedMotion()
  const titleId = useId()
  const descriptionId = useId()
  const fieldIdPrefix = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return
    if (open) {
      if (!dialog.open) dialog.showModal()
      document.body.style.overflow = 'hidden'
      inputRef.current?.focus()
      previousOpenRef.current = true
      return
    }
    if (dialog.open) dialog.close()
    if (previousOpenRef.current) {
      previousOpenRef.current = false
      document.body.style.overflow = ''
      triggerRef.current?.focus()
    }
  }, [open, triggerRef])

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return
    const handleCancel = (event: Event) => {
      event.preventDefault()
      onClose()
    }
    dialog.addEventListener('cancel', handleCancel)
    return () => dialog.removeEventListener('cancel', handleCancel)
  }, [onClose])

  function handleDialogClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void session.search(session.values, 1)
  }

  function handleReset() {
    session.reset()
    inputRef.current?.focus()
  }

  function handlePageChange(page: number) {
    resultsRef.current?.scrollIntoView?.({ block: 'start' })
    void session.goToPage(page)
  }

  const optionsType = typeOptions(session.values, session.response)
  const optionsSection = sectionOptions(session.values, session.response)

  function errorProps(field: SearchFormField) {
    const hasError = session.fieldErrors[field] !== undefined
    return {
      'aria-invalid': hasError,
      'aria-describedby': hasError ? `${fieldIdPrefix}-${field}-error` : undefined,
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClick={handleDialogClick}
      className="fixed inset-x-0 top-0 m-0 h-auto max-h-[calc(100dvh-2rem)] w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-foreground backdrop:bg-overlay open:block"
    >
      <motion.div
        initial={reduceMotion ? false : { y: '-100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{
          duration: reduceMotion ? 0 : MOTION_DURATION.slow,
          ease: reduceMotion ? 'linear' : MOTION_EASING.entrance,
        }}
        className="mx-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-7xl flex-col overflow-hidden rounded-b-lg border border-t-0 border-border bg-page shadow-md"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="font-heading text-h2 font-bold text-foreground">
              Buscar en el portal
            </h2>
            <p id={descriptionId} className="font-body text-body text-muted">
              Configura el texto y los filtros antes de buscar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-foreground hover:bg-surface focus-visible:focus-ring"
          >
            <Icon icon={X} label="Cerrar" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="grid gap-3 md:grid-cols-2 lg:grid-cols-4"
          >
            <div className="flex flex-col gap-1 lg:col-span-2">
              <label
                htmlFor={`${fieldIdPrefix}-q`}
                className="font-body text-body font-semibold text-foreground"
              >
                Texto
              </label>
              <input
                ref={inputRef}
                id={`${fieldIdPrefix}-q`}
                name="q"
                type="search"
                value={session.values.q}
                onChange={(event) => session.updateValue('q', event.target.value)}
                maxLength={200}
                placeholder="Buscar en el portal"
                {...errorProps('q')}
                className={controlClass}
              />
              <FieldError
                id={`${fieldIdPrefix}-q-error`}
                field="q"
                errors={session.fieldErrors}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor={`${fieldIdPrefix}-type`}
                className="font-body text-body font-semibold text-foreground"
              >
                Tipo
              </label>
              <select
                id={`${fieldIdPrefix}-type`}
                name="type"
                value={session.values.type}
                onChange={(event) => session.updateValue('type', event.target.value)}
                {...errorProps('type')}
                className={controlClass}
              >
                <option value="">Todos</option>
                {optionsType.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <FieldError
                id={`${fieldIdPrefix}-type-error`}
                field="type"
                errors={session.fieldErrors}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor={`${fieldIdPrefix}-section`}
                className="font-body text-body font-semibold text-foreground"
              >
                Sección
              </label>
              <select
                id={`${fieldIdPrefix}-section`}
                name="section"
                value={session.values.section}
                onChange={(event) => session.updateValue('section', event.target.value)}
                {...errorProps('section')}
                className={controlClass}
              >
                <option value="">Todas</option>
                {optionsSection.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <FieldError
                id={`${fieldIdPrefix}-section-error`}
                field="section"
                errors={session.fieldErrors}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor={`${fieldIdPrefix}-year`}
                className="font-body text-body font-semibold text-foreground"
              >
                Año
              </label>
              <input
                id={`${fieldIdPrefix}-year`}
                name="year"
                type="number"
                min={1900}
                max={2100}
                value={session.values.year}
                onChange={(event) => session.updateValue('year', event.target.value)}
                {...errorProps('year')}
                className={controlClass}
              />
              <FieldError
                id={`${fieldIdPrefix}-year-error`}
                field="year"
                errors={session.fieldErrors}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor={`${fieldIdPrefix}-from`}
                className="font-body text-body font-semibold text-foreground"
              >
                Desde
              </label>
              <input
                id={`${fieldIdPrefix}-from`}
                name="from"
                type="date"
                value={session.values.from}
                onChange={(event) => session.updateValue('from', event.target.value)}
                {...errorProps('from')}
                className={controlClass}
              />
              <FieldError
                id={`${fieldIdPrefix}-from-error`}
                field="from"
                errors={session.fieldErrors}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor={`${fieldIdPrefix}-to`}
                className="font-body text-body font-semibold text-foreground"
              >
                Hasta
              </label>
              <input
                id={`${fieldIdPrefix}-to`}
                name="to"
                type="date"
                value={session.values.to}
                onChange={(event) => session.updateValue('to', event.target.value)}
                {...errorProps('to')}
                className={controlClass}
              />
              <FieldError
                id={`${fieldIdPrefix}-to-error`}
                field="to"
                errors={session.fieldErrors}
              />
            </div>

            <div className="flex flex-wrap items-end gap-2 md:col-span-2 lg:col-span-4">
              <button
                type="submit"
                disabled={session.status === 'loading'}
                className={actionButtonClass}
              >
                <Icon icon={Search} decorative size="sm" />
                Buscar
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-border-control bg-background px-4 py-2 font-body text-body font-semibold text-foreground hover:bg-surface active:bg-surface focus-visible:focus-ring"
              >
                Limpiar búsqueda
              </button>
            </div>
          </form>

          <div className="mt-4">
            {session.status === 'idle' && Object.keys(session.fieldErrors).length === 0 ? (
              <Alert
                variant="info"
                title={
                  session.validationMessage ??
                  'Escribe al menos dos caracteres o aplica un filtro para buscar.'
                }
              />
            ) : null}
            {session.status === 'loading' ? <LoadingState label="Buscando resultados" /> : null}
            {session.status === 'error' ? (
              <Alert
                variant="error"
                title={session.error ?? 'No fue posible completar la búsqueda.'}
              />
            ) : null}
            {session.status === 'success' && session.response !== null ? (
              <SearchResults
                response={session.response}
                resultsRef={resultsRef}
                onClose={onClose}
                onPageChange={handlePageChange}
              />
            ) : null}
          </div>
        </div>
      </motion.div>
    </dialog>
  )
}
