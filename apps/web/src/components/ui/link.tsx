import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/cn'

const variantClasses = {
  inline: 'underline decoration-1 underline-offset-4 hover:decoration-2',
  standalone:
    'inline-flex min-h-11 items-center font-semibold no-underline underline-offset-4 hover:underline focus-visible:underline',
} as const

export type LinkVariant = keyof typeof variantClasses

export type LinkProps = ComponentPropsWithoutRef<'a'> & {
  variant?: LinkVariant
}

export function Link({ variant = 'inline', className, ...props }: LinkProps) {
  return (
    <a
      className={cn(
        'font-body text-body text-link transition duration-fast ease-standard hover:text-link-hover focus-visible:focus-ring',
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  )
}
