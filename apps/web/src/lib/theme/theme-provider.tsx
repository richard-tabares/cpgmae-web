'use client'

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { ToastProvider } from '@/components/ui/toast'
import { cn } from '@/lib/cn'
import { writeThemeCookie, type Portal, type Theme } from './theme'

type ThemeContextValue = {
  theme: Theme
  portal: Portal
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (context === null) {
    throw new Error('useTheme debe usarse dentro de PortalTheme')
  }
  return context
}

export type PortalThemeProps = {
  portal: Portal
  initialTheme: Theme
  children: ReactNode
  className?: string
}

export function PortalTheme({ portal, initialTheme, children, className }: PortalThemeProps) {
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [announcement, setAnnouncement] = useState('')

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === 'dark' ? 'light' : 'dark'
      writeThemeCookie(portal, next)
      setAnnouncement(next === 'dark' ? 'Tema oscuro activado' : 'Tema claro activado')
      return next
    })
  }, [portal])

  const value = useMemo(() => ({ theme, portal, toggleTheme }), [portal, theme, toggleTheme])

  return (
    <ThemeContext.Provider value={value}>
      <div
        data-theme={theme}
        data-portal={portal}
        style={{ colorScheme: theme }}
        className={cn(
          'min-h-screen bg-page text-foreground transition-colors duration-fast ease-standard',
          className,
        )}
      >
        <ToastProvider>{children}</ToastProvider>
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </div>
      </div>
    </ThemeContext.Provider>
  )
}
