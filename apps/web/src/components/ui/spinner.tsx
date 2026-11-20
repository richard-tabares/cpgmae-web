import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import { VisuallyHidden } from './visually-hidden'

export type SpinnerProps = {
  label?: string
  announce?: boolean
  className?: string
}

export function Spinner({ label = 'Cargando', announce = true, className }: SpinnerProps) {
  return (
    <span
      role={announce ? 'status' : undefined}
      aria-live={announce ? 'polite' : undefined}
      className={cn('inline-flex items-center justify-center', className)}
    >
      {announce ? <VisuallyHidden>{label}</VisuallyHidden> : null}
      <LoaderCircle aria-hidden="true" focusable="false" className="size-5 animate-spin" />
    </span>
  )
}
