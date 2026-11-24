'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Icon } from './icon'

export type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
} as const

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  className,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return
    if (open && !dialog.open) {
      dialog.showModal()
      document.body.style.overflow = 'hidden'
    }
    if (!open && dialog.open) {
      dialog.close()
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return
    const handleCancel = (event: Event) => {
      event.preventDefault()
      onClose()
    }
    dialog.addEventListener('cancel', handleCancel)
    return () => dialog.removeEventListener('cancel', handleCancel)
  }, [onClose])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description === undefined ? undefined : descriptionId}
      className={cn(
        'w-[calc(100%-2rem)] rounded-lg border border-border bg-background p-0 text-foreground shadow-md backdrop:bg-neutral-900/60',
        sizeClasses[size],
        className,
      )}
      onClose={onClose}
    >
      <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="font-heading text-h2 font-bold text-foreground">
            {title}
          </h2>
          {description === undefined ? null : (
            <p id={descriptionId} className="font-body text-body text-muted">
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-foreground hover:bg-surface focus-visible:focus-ring"
        >
          <Icon icon={X} label="Cerrar" />
        </button>
      </div>
      <div className="max-h-[70vh] overflow-y-auto px-6 py-4 font-body text-body">{children}</div>
      {footer === undefined ? null : (
        <div className="flex flex-wrap justify-end gap-3 border-t border-border px-6 py-4">
          {footer}
        </div>
      )}
    </dialog>
  )
}
