'use client'

import Link from 'next/link'
import { Button, Field, getFieldDescribedBy } from '@/components/ui'
import { cn } from '@/lib/cn'

const controlClass =
  'min-h-11 w-full rounded-md border border-border-control bg-background px-3 py-2 font-body text-body text-foreground placeholder:text-muted focus-visible:focus-ring'

export type FilterField =
  | {
      kind: 'search'
      name: string
      label: string
      defaultValue?: string
      placeholder?: string
    }
  | {
      kind: 'select'
      name: string
      label: string
      defaultValue?: string
      options: Array<{ value: string; label: string }>
    }
  | {
      kind: 'date'
      name: string
      label: string
      defaultValue?: string
    }
  | {
      kind: 'checkbox'
      name: string
      label: string
      defaultChecked?: boolean
    }

export function ListFilters({
  action,
  fields,
  resetHref,
}: {
  action: string
  fields: FilterField[]
  resetHref: string
}) {
  return (
    <form
      method="get"
      action={action}
      className="flex flex-col gap-3 rounded-md border border-border bg-background p-4 md:flex-row md:flex-wrap md:items-end"
    >
      {fields.map((field) => {
        const id = `filter-${field.name}`
        if (field.kind === 'checkbox') {
          return (
            <div key={field.name} className="flex min-h-11 items-center gap-2">
              <input
                id={id}
                name={field.name}
                type="checkbox"
                value="true"
                defaultChecked={field.defaultChecked}
                className="size-5 accent-[var(--color-action)] focus-visible:focus-ring"
              />
              <label htmlFor={id} className="font-body text-body text-foreground">
                {field.label}
              </label>
            </div>
          )
        }

        const description = undefined
        return (
          <div key={field.name} className="min-w-48 flex-1">
            <Field id={id} label={field.label}>
              {field.kind === 'search' ? (
                <input
                  id={id}
                  name={field.name}
                  type="search"
                  defaultValue={field.defaultValue}
                  placeholder={field.placeholder}
                  aria-describedby={getFieldDescribedBy(id, description)}
                  className={cn(controlClass)}
                />
              ) : field.kind === 'date' ? (
                <input
                  id={id}
                  name={field.name}
                  type="date"
                  defaultValue={field.defaultValue}
                  aria-describedby={getFieldDescribedBy(id, description)}
                  className={cn(controlClass)}
                />
              ) : (
                <select
                  id={id}
                  name={field.name}
                  defaultValue={field.defaultValue ?? ''}
                  aria-describedby={getFieldDescribedBy(id, description)}
                  className={cn(controlClass)}
                >
                  {field.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </div>
        )
      })}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit">Filtrar</Button>
        <Link
          href={resetHref}
          className="inline-flex min-h-11 items-center rounded-md px-3 py-2 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
        >
          Limpiar
        </Link>
      </div>
    </form>
  )
}
