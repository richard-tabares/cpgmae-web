'use client'

import { createContext } from 'react'
import type { ToastOptions, ToastRecord } from './types'

export type ToastContextValue = {
  toasts: readonly ToastRecord[]
  toast: (options: ToastOptions) => string
  dismiss: (id: string) => void
  pause: (id: string) => void
  resume: (id: string) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)
