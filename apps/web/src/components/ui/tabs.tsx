'use client'

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type TabItem = {
  id: string
  label: string
  content: ReactNode
}

export type TabsProps = {
  tabs: TabItem[]
  defaultId?: string
  ariaLabel: string
  className?: string
}

export function Tabs({ tabs, defaultId, ariaLabel, className }: TabsProps) {
  const baseId = useId()
  const [activeId, setActiveId] = useState(defaultId ?? tabs[0]?.id ?? '')
  const tabRefs = useRef(new Map<string, HTMLButtonElement>())

  const active = tabs.find((tab) => tab.id === activeId) ?? tabs[0]

  function focusTab(id: string) {
    setActiveId(id)
    tabRefs.current.get(id)?.focus()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (tabs.length === 0) return
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = tabs.length - 1
    if (nextIndex === null) return
    event.preventDefault()
    const next = tabs[nextIndex]
    if (next !== undefined) focusTab(next.id)
  }

  if (active === undefined) return null

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex flex-wrap gap-2 border-b border-border"
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === active.id
          return (
            <button
              key={tab.id}
              ref={(node) => {
                if (node === null) {
                  tabRefs.current.delete(tab.id)
                } else {
                  tabRefs.current.set(tab.id, node)
                }
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveId(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                'min-h-11 rounded-t-md px-4 py-2 font-body text-body font-semibold focus-visible:focus-ring',
                selected
                  ? 'border-b-2 border-action text-link'
                  : 'text-muted hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      <div
        role="tabpanel"
        id={`${baseId}-panel-${active.id}`}
        aria-labelledby={`${baseId}-tab-${active.id}`}
        tabIndex={0}
        className="focus-visible:focus-ring"
      >
        {active.content}
      </div>
    </div>
  )
}
