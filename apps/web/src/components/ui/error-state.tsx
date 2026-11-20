import { useId, type ReactNode } from 'react'
import { CircleX } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Icon } from './icon'

export type ErrorStateProps = {
  title: string
  description?: string
  action?: ReactNode
  headingLevel?: 2 | 3 | 4
  className?: string
}

export function ErrorState({
  title,
  description,
  action,
  headingLevel = 2,
  className,
}: ErrorStateProps) {
  const titleId = useId()
  const Heading = headingLevel === 2 ? 'h2' : headingLevel === 3 ? 'h3' : 'h4'

  return (
    <section
      role="alert"
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col items-center gap-3 rounded-md border border-border bg-error-bg px-6 py-12 text-center',
        className,
      )}
    >
      <Icon icon={CircleX} decorative size="lg" className="text-error" />
      <Heading id={titleId} className="font-heading text-h2 font-bold text-foreground">
        {title}
      </Heading>
      {description ? (
        <p className="max-w-measure font-body text-lead text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </section>
  )
}
