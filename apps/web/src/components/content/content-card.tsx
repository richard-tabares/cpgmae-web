import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'

export function ContentCard({
  title,
  href,
  summary,
  meta,
  image,
  className,
}: {
  title: string
  href: string
  summary?: string | null
  meta?: ReactNode
  image?: ReactNode
  className?: string
}) {
  return (
    <article
      className={cn(
        'flex h-full flex-col overflow-hidden rounded-lg border border-border bg-background shadow-sm',
        className,
      )}
    >
      {image === undefined ? null : <div className="aspect-video w-full bg-surface">{image}</div>}
      <div className="flex flex-1 flex-col gap-3 p-4">
        {meta === undefined ? null : <div className="flex flex-wrap gap-2 text-muted">{meta}</div>}
        <h3 className="font-heading text-h3 font-bold text-foreground">
          <Link href={href} className="hover:underline focus-visible:focus-ring">
            {title}
          </Link>
        </h3>
        {summary === null || summary === undefined || summary.length === 0 ? null : (
          <p className="font-body text-body text-muted">{summary}</p>
        )}
        <Link
          href={href}
          aria-label={title.trim().length > 0 ? `Leer más sobre ${title}` : 'Leer más'}
          className="mt-auto inline-flex min-h-11 items-center gap-1 font-body text-body font-semibold text-link hover:underline focus-visible:focus-ring"
        >
          Leer más
          <Icon icon={ArrowRight} decorative size="sm" />
        </Link>
      </div>
    </article>
  )
}

export function ContentGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
}
