'use client'

import { AnimatePresence } from 'motion/react'
import { Toast } from './toast'
import type { ToastRecord } from './types'

export type ToastViewportProps = {
  toasts: readonly ToastRecord[]
  onDismiss: (id: string) => void
  onPause: (id: string) => void
  onResume: (id: string) => void
}

export function ToastViewport({ toasts, onDismiss, onPause, onResume }: ToastViewportProps) {
  return (
    <div
      role="region"
      aria-label="Notificaciones"
      className="pointer-events-none fixed top-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-3"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            toast={toast}
            onDismiss={onDismiss}
            onPause={onPause}
            onResume={onResume}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}
