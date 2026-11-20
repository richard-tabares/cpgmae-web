import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

const variantClasses = {
  neutral: 'bg-neutral-100 text-foreground',
  info: 'bg-info-bg text-info',
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  error: 'bg-error-bg text-error',
} as const

export type BadgeVariant = keyof typeof variantClasses

export type BadgeProps = {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
}

export function Badge({ variant = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 font-body text-body font-semibold',
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  )
}
