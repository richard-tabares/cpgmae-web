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
      onClick={toggleTheme}
      className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md border border-border-control bg-background px-3 py-2 font-body text-body font-semibold text-foreground hover:bg-surface focus-visible:focus-ring"
    >
      <Icon icon={isDark ? Sun : Moon} decorative size="sm" />
      <span>Tema oscuro</span>
    </button>
  )
}
