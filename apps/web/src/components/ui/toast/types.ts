export type ToastVariant = 'info' | 'success' | 'warning' | 'error'

export type ToastAction = {
  label: string
  onClick: () => void
}

export type ToastOptions = {
  title: string
  description?: string
  variant?: ToastVariant
  duration?: number | null
  action?: ToastAction
}

export type ToastRecord = {
  id: string
  title: string
  description?: string
  variant: ToastVariant
  duration: number | null
  action?: ToastAction
  restoreFocusTo: HTMLElement | null
}
