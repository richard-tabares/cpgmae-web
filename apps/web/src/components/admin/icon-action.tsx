import type { ComponentPropsWithRef } from 'react'
import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import { Button, Icon, type ButtonVariant } from '@/components/ui'
import { cn } from '@/lib/cn'

const actionIconClass =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-link hover:bg-surface focus-visible:focus-ring'

export type IconActionLinkProps = {
  href: string
  icon: LucideIcon
  label: string
  native?: boolean
  className?: string
}

export function IconActionLink({
  href,
  icon,
  label,
  native = false,
  className,
}: IconActionLinkProps) {
  const classes = cn(actionIconClass, className)

  if (native) {
    return (
      <a href={href} aria-label={label} title={label} className={classes}>
        <Icon icon={icon} decorative size="sm" />
      </a>
    )
  }

  return (
    <Link href={href} aria-label={label} title={label} className={classes}>
      <Icon icon={icon} decorative size="sm" />
    </Link>
  )
}

export type IconActionButtonProps = Omit<ComponentPropsWithRef<'button'>, 'children'> & {
  icon: LucideIcon
  label: string
  variant?: ButtonVariant
  isLoading?: boolean
  loadingLabel?: string
}

export function IconActionButton({
  icon,
  label,
  variant = 'secondary',
  isLoading = false,
  loadingLabel,
  className,
  disabled,
  ...props
}: IconActionButtonProps) {
  return (
    <Button
      {...props}
      variant={variant}
      isLoading={isLoading}
      loadingLabel={loadingLabel ?? label}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn('min-h-11 min-w-11 px-0', className)}
    >
      {isLoading ? null : <Icon icon={icon} decorative size="sm" />}
    </Button>
  )
}
