'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ToastContext } from './toast-context'
import { ToastViewport } from './toast-viewport'
import type { ToastOptions, ToastRecord } from './types'

const DEFAULT_MAX_VISIBLE = 3
const DEFAULT_DURATION = 8000

type Announcement = {
  message: string
  politeness: 'polite' | 'assertive'
}

export type ToastProviderProps = {
  children: ReactNode
  maxVisible?: number
  defaultDuration?: number
}

function isPersistent(variant: ToastRecord['variant']): boolean {
  return variant === 'error' || variant === 'warning'
}

export function ToastProvider({
  children,
  maxVisible = DEFAULT_MAX_VISIBLE,
  defaultDuration = DEFAULT_DURATION,
}: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastRecord[]>([])
  const [announcement, setAnnouncement] = useState<Announcement | null>(null)
  const [timerRevision, setTimerRevision] = useState(0)
  const toastsRef = useRef<ToastRecord[]>([])
  const timersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const pausedRef = useRef(new Set<string>())
  const counterRef = useRef(0)

  const dismiss = useCallback((id: string) => {
    const record = toastsRef.current.find((toast) => toast.id === id)
    const activeElement = typeof document !== 'undefined' ? document.activeElement : null
    const toastElement =
      typeof document !== 'undefined' ? document.querySelector(`[data-toast-id="${id}"]`) : null

    if (
      record &&
      activeElement instanceof HTMLElement &&
      toastElement instanceof HTMLElement &&
      toastElement.contains(activeElement) &&
      record.restoreFocusTo?.isConnected
    ) {
      record.restoreFocusTo.focus()
    }

    const timer = timersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timersRef.current.delete(id)
    }
    pausedRef.current.delete(id)

    const next = toastsRef.current.filter((toast) => toast.id !== id)
    toastsRef.current = next
    setToasts(next)
  }, [])

  const toast = useCallback(
    (options: ToastOptions) => {
      const id = `toast-${Date.now()}-${counterRef.current}`
      counterRef.current += 1
      const variant = options.variant ?? 'info'
      const duration =
        options.duration !== undefined
          ? options.duration
          : isPersistent(variant)
            ? null
            : defaultDuration
      const record: ToastRecord = {
        id,
        title: options.title,
        variant,
        duration,
        restoreFocusTo:
          typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null,
      }
      if (options.description) record.description = options.description
      if (options.action) record.action = options.action

      const next = [...toastsRef.current, record]
      toastsRef.current = next
      setToasts(next)
      setAnnouncement({
        message: `${record.title}${record.description ? `. ${record.description}` : ''}`,
        politeness: isPersistent(variant) ? 'assertive' : 'polite',
      })

      return id
    },
    [defaultDuration],
  )

  const pause = useCallback((id: string) => {
    const timer = timersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timersRef.current.delete(id)
    }
    pausedRef.current.add(id)
    setTimerRevision((revision) => revision + 1)
  }, [])

  const resume = useCallback((id: string) => {
    if (!pausedRef.current.delete(id)) return
    setTimerRevision((revision) => revision + 1)
  }, [])

  useEffect(() => {
    const visible = toasts.slice(0, maxVisible)
    const visibleIds = new Set(visible.map((toast) => toast.id))

    for (const [id, timer] of timersRef.current) {
      if (!visibleIds.has(id)) {
        clearTimeout(timer)
        timersRef.current.delete(id)
      }
    }

    for (const toast of visible) {
      if (timersRef.current.has(toast.id)) continue
      if (pausedRef.current.has(toast.id)) continue
      if (toast.duration === null) continue

      const timer = setTimeout(() => {
        dismiss(toast.id)
      }, toast.duration)
      timersRef.current.set(toast.id, timer)
    }
  }, [dismiss, maxVisible, timerRevision, toasts])

  useEffect(() => {
    if (!announcement) return

    const timer = setTimeout(() => {
      setAnnouncement(null)
    }, 1000)

    return () => {
      clearTimeout(timer)
    }
  }, [announcement])

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer)
      }
      timers.clear()
    }
  }, [])

  const visibleToasts = toasts.slice(0, maxVisible)
  const value = useMemo(
    () => ({ toasts, toast, dismiss, pause, resume }),
    [dismiss, pause, resume, toast, toasts],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={visibleToasts} onDismiss={dismiss} onPause={pause} onResume={resume} />
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement?.politeness === 'polite' ? announcement.message : ''}
      </div>
      <div aria-live="assertive" aria-atomic="true" className="sr-only">
        {announcement?.politeness === 'assertive' ? announcement.message : ''}
      </div>
    </ToastContext.Provider>
  )
}
