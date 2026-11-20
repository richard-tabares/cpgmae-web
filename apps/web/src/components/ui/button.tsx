import type { ComponentPropsWithRef } from 'react'
import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Icon } from './icon'
import { VisuallyHidden } from './visually-hidden'

const variantClasses = {
  primary:
    'bg-action text-inverse hover:bg-action-hover active:bg-action-active focus-visible:focus-ring-inverse disabled:bg-neutral-100 disabled:text-neutral-600',
  secondary:
    'border border-border-control bg-background text-foreground hover:bg-surface active:bg-neutral-100 focus-visible:focus-ring disabled:border-neutral-300 disabled:bg-neutral-100 disabled:text-neutral-600',
  tertiary:
    'bg-transparent text-link hover:bg-surface active:bg-neutral-100 focus-visible:focus-ring disabled:bg-transparent disabled:text-neutral-600',
  danger:
    'bg-danger text-inverse hover:bg-danger-hover active:bg-danger-active focus-visible:focus-ring-inverse disabled:bg-neutral-100 disabled:text-neutral-600',
} as const

export type ButtonVariant = keyof typeof variantClasses

export type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: ButtonVariant
  isLoading?: boolean
  loadingLabel?: string
}

export function Button({
  variant = 'primary',
  isLoading = false,
  loadingLabel = 'Cargando',
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 font-body text-body font-semibold transition duration-fast ease-standard disabled:cursor-not-allowed',
        variantClasses[variant],
        className,
      )}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      {...props}
    >
      {isLoading ? (
        <Icon icon={LoaderCircle} decorative size="sm" className="animate-spin" />
      ) : null}
      <span>{children}</span>
      {isLoading ? <VisuallyHidden>{loadingLabel}</VisuallyHidden> : null}
    </button>
  )
}
