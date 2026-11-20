import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Spinner } from './spinner'

export type LoadingStateProps = {
  label?: string
  children?: ReactNode
  className?: string
}

export function LoadingState({
  label = 'Cargando contenido',
  children,
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('flex flex-col items-center gap-3 py-8 text-center', className)}
    >
      <Spinner announce={false} />
      <p className="font-body text-body text-muted">{label}</p>
      {children}
    </div>
  )
}
