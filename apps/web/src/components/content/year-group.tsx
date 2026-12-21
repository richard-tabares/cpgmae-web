import type { ReactNode } from 'react'

export function YearGroupSection({ year, children }: { year: number; children: ReactNode }) {
  const headingId = `year-${year}`
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="font-heading text-h2 font-bold text-foreground">
        {year}
      </h2>
      {children}
    </section>
  )
}
