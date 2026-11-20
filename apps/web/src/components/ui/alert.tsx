import type { ReactNode } from 'react'
import { CircleCheck, CircleX, Info, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Icon } from './icon'

const variantClasses = {
  info: 'border-info bg-info-bg text-info',
  success: 'border-success bg-success-bg text-success',
  warning: 'border-warning bg-warning-bg text-warning',
  error: 'border-error bg-error-bg text-error',
} as const

const variantIcons = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX,
} as const

const variantRoles = {
  info: 'status',
  success: 'status',
  warning: 'alert',
  error: 'alert',
} as const

export type AlertVariant = keyof typeof variantClasses

export type AlertProps = {
  variant?: AlertVariant
  title: string
  children?: ReactNode
  action?: ReactNode
  className?: string
}

export function Alert({ variant = 'info', title, children, action, className }: AlertProps) {
  return (
    <div
      role={variantRoles[variant]}
      className={cn(
        'flex gap-3 rounded-md border-l-4 p-4 font-body text-body',
        variantClasses[variant],
        className,
      )}
    >
      <Icon icon={variantIcons[variant]} decorative size="md" className="mt-0.5 shrink-0" />
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{title}</p>
        {children ? <div>{children}</div> : null}
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
    </div>
  )
}
