import type { ReactNode } from 'react'

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string
  description?: string | null
  actions?: ReactNode
  eyebrow?: string
}) {
  return (
    <header className="flex flex-col gap-3">
      {eyebrow === undefined ? null : (
        <p className="font-body text-body font-semibold uppercase tracking-wide text-link">
          {eyebrow}
        </p>
      )}
      <h1 className="font-heading text-h1 font-black text-foreground">{title}</h1>
      {description === null || description === undefined || description.length === 0 ? null : (
        <p className="max-w-measure font-body text-lead text-muted">{description}</p>
      )}
      {actions === undefined ? null : <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  )
}
