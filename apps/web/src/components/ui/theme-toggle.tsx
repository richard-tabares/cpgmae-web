'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/lib/theme/theme-provider'
import { Icon } from './icon'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      aria-pressed={isDark}
      aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      title={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      onClick={toggleTheme}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border-control bg-background text-foreground hover:bg-surface focus-visible:focus-ring"
    >
      <Icon icon={isDark ? Sun : Moon} decorative size="sm" />
    </button>
  )
}
