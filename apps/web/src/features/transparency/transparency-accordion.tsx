'use client'

import { useId, useState } from 'react'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import type { TransparencyLandingSection } from '@cpgmae/contracts/mission'
import { formatDate } from '@/lib/dates'

export function TransparencyAccordion({ sections }: { sections: TransparencyLandingSection[] }) {
  const baseId = useId()
  const [openId, setOpenId] = useState<string | null>(null)

  return (
    <div className="divide-y divide-border rounded-md border border-border bg-background">
      {sections.map((section) => {
        const open = openId === section.id
        const triggerId = `${baseId}-trigger-${section.id}`
        const panelId = `${baseId}-panel-${section.id}`

        return (
          <section key={section.id}>
            <h2>
              <button
                id={triggerId}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() =>
                  setOpenId((current) => (current === section.id ? null : section.id))
                }
                className="flex min-h-11 w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-surface focus-visible:focus-ring"
              >
                <span className="flex items-baseline gap-3">
                  <span className="font-heading text-h3 font-bold text-foreground">
                    {section.position}
                  </span>
                  <span className="font-heading text-h3 font-bold text-foreground">
                    {section.name}
                  </span>
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`size-5 shrink-0 text-muted ${open ? 'rotate-180' : ''}`}
                />
              </button>
            </h2>
            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              hidden={!open}
              className="flex flex-col gap-4 bg-surface px-5 py-4"
            >
              {section.description === null ? null : (
                <p className="font-body text-body text-muted">{section.description}</p>
              )}
              {section.notApplicable ? (
                <div className="rounded-md border border-border bg-background p-4">
                  <p className="font-body text-body font-semibold text-foreground">No aplica</p>
                  {section.justification === null ? null : (
                    <p className="font-body text-body text-muted">{section.justification}</p>
                  )}
                </div>
              ) : section.items.length === 0 ? (
                <p className="font-body text-body text-muted">
                  Esta sección aún no tiene ítems publicados.
                </p>
              ) : (
                <>
                  <p className="font-body text-body text-muted">
                    {section.itemCount} ítems publicados
                  </p>
                  <ul className="flex flex-col divide-y divide-border">
                    {section.items.map((item) => (
                      <li key={item.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                        <p className="font-body text-body text-muted">
                          {item.contentType} ·{' '}
                          {item.contentPublishedAt === null
                            ? 'Sin fecha'
                            : formatDate(item.contentPublishedAt)}
                        </p>
                        <Link
                          href={item.contentUrl}
                          className="font-heading text-h3 font-bold text-foreground hover:underline focus-visible:focus-ring"
                        >
                          {item.contentTitle}
                        </Link>
                        {item.contentSummary === null ? null : (
                          <p className="font-body text-body text-muted">{item.contentSummary}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <Link
                href={`/transparencia/${section.code}`}
                className="inline-flex min-h-11 w-fit items-center font-body text-body font-semibold text-link hover:underline focus-visible:focus-ring"
              >
                Ver sección
              </Link>
            </div>
          </section>
        )
      })}
    </div>
  )
}
