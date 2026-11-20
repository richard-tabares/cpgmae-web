'use client'

import { CircleCheck, CircleX, Info, TriangleAlert, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/cn'
import { MOTION_DURATION, MOTION_EASING } from '@/lib/design-tokens/tokens.generated'
import { Button } from '../button'
import { Icon } from '../icon'
import type { ToastRecord, ToastVariant } from './types'

const variantStyles: Record<ToastVariant, string> = {
  info: 'border-info',
  success: 'border-success',
  warning: 'border-warning',
  error: 'border-error',
}

const variantIconStyles: Record<ToastVariant, string> = {
  info: 'text-info',
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-error',
}

const variantIcons = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX,
} as const

export type ToastProps = {
  toast: ToastRecord
  onDismiss: (id: string) => void
  onPause: (id: string) => void
  onResume: (id: string) => void
}

export function Toast({ toast, onDismiss, onPause, onResume }: ToastProps) {
  const reduceMotion = useReducedMotion()
  const titleId = `toast-${toast.id}-title`
  const descriptionId = toast.description ? `toast-${toast.id}-description` : undefined

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
      transition={{
        duration: reduceMotion ? 0 : MOTION_DURATION.normal,
        ease: reduceMotion ? 'linear' : MOTION_EASING.standard,
      }}
      role="group"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      data-toast-id={toast.id}
      className={cn(
        'pointer-events-auto w-full rounded-md border-l-4 bg-background p-4 font-body text-body text-foreground shadow-md',
        variantStyles[toast.variant],
      )}
      onMouseEnter={() => onPause(toast.id)}
      onMouseLeave={() => onResume(toast.id)}
      onFocus={() => onPause(toast.id)}
      onBlur={(event) => {
        const nextTarget = event.relatedTarget
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          onResume(toast.id)
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onDismiss(toast.id)
        }
      }}
    >
      <div className="flex items-start gap-3">
        <Icon
          icon={variantIcons[toast.variant]}
          decorative
          size="md"
          className={cn('mt-0.5 shrink-0', variantIconStyles[toast.variant])}
        />
        <div className="flex-1">
          <p id={titleId} className="font-semibold">
            {toast.title}
          </p>
          {toast.description ? (
            <p id={descriptionId} className="mt-1 text-muted">
              {toast.description}
            </p>
          ) : null}
          {toast.action ? (
            <div className="mt-3">
              <Button variant="secondary" onClick={toast.action.onClick}>
                {toast.action.label}
              </Button>
            </div>
          ) : null}
        </div>
        <Button
          variant="tertiary"
          aria-label="Cerrar notificación"
          className="min-h-11 min-w-11 px-0"
          onClick={() => onDismiss(toast.id)}
        >
          <X aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </motion.div>
  )
}
