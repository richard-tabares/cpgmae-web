import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

const sizeClasses = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-6',
} as const

export type IconSize = keyof typeof sizeClasses

export type IconProps = {
  icon: LucideIcon
  label?: string
  decorative?: boolean
  size?: IconSize
  className?: string
}

export function Icon({
  icon: IconComponent,
  label,
  decorative,
  size = 'md',
  className,
}: IconProps) {
  const isDecorative = decorative ?? !label

  if (isDecorative) {
    return (
      <IconComponent
        aria-hidden="true"
        focusable="false"
        className={cn(sizeClasses[size], className)}
      />
    )
  }

  return (
    <IconComponent role="img" aria-label={label} className={cn(sizeClasses[size], className)} />
  )
}
