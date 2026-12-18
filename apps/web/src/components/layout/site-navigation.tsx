'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Menu, X } from 'lucide-react'
import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'
import type { NavItem } from '@/lib/navigation'

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

function DesktopMenuItem({
  item,
  pathname,
  expanded,
  onOpen,
  onClose,
}: {
  item: NavItem
  pathname: string
  expanded: boolean
  onOpen: () => void
  onClose: () => void
}) {
  const id = `submenu-${item.href.replaceAll('/', '-')}`
  const active = isActive(pathname, item.href)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const openedByHoverRef = useRef(false)
  const hasChildren = item.children !== undefined

  return (
    <li
      className="relative"
      onPointerEnter={(event) => {
        if (hasChildren && event.pointerType === 'mouse') {
          if (!expanded) openedByHoverRef.current = true
          onOpen()
        }
      }}
      onPointerLeave={(event) => {
        if (!hasChildren || event.pointerType !== 'mouse') return
        if (
          event.relatedTarget instanceof Node &&
          event.currentTarget.contains(event.relatedTarget)
        ) {
          return
        }
        openedByHoverRef.current = false
        onClose()
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          openedByHoverRef.current = false
          onClose()
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && expanded) {
          openedByHoverRef.current = false
          onClose()
          buttonRef.current?.focus()
        }
      }}
    >
      {item.children === undefined ? (
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'inline-flex min-h-11 items-center rounded-md px-3 py-2 font-body text-body font-semibold text-foreground hover:bg-surface focus-visible:focus-ring',
            active ? 'text-link' : '',
          )}
        >
          {item.label}
        </Link>
      ) : (
        <>
          <div className="flex items-center rounded-md hover:bg-surface">
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-11 items-center py-2 pl-3 pr-1 font-body text-body font-semibold text-foreground focus-visible:focus-ring',
                active ? 'text-link' : '',
              )}
            >
              {item.label}
            </Link>
            <button
              ref={buttonRef}
              type="button"
              aria-expanded={expanded}
              aria-controls={id}
              aria-label={`Submenú de ${item.label}`}
              onClick={() => {
                if (!expanded) {
                  openedByHoverRef.current = false
                  onOpen()
                  return
                }
                if (openedByHoverRef.current) {
                  openedByHoverRef.current = false
                  return
                }
                onClose()
              }}
              className="inline-flex min-h-11 items-center px-2 py-2 focus-visible:focus-ring"
            >
              <Icon icon={ChevronDown} decorative size="sm" />
            </button>
          </div>
          {expanded ? (
            <ul
              id={id}
              className="absolute left-0 top-full z-20 min-w-64 rounded-md border border-border bg-background p-2 shadow-md"
            >
              {item.children.map((child) => (
                <li key={child.href}>
                  <Link
                    href={child.href}
                    aria-current={pathname === child.href ? 'page' : undefined}
                    className="flex min-h-11 items-center rounded-md px-3 py-2 font-body text-body text-foreground hover:bg-surface focus-visible:focus-ring"
                    onClick={onClose}
                  >
                    {child.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
    </li>
  )
}

function DesktopMenu({ items }: { items: NavItem[] }) {
  const pathname = usePathname()
  const [open, setOpen] = useState<string | null>(null)

  return (
    <nav aria-label="Menú principal" className="hidden lg:block">
      <ul className="flex flex-wrap items-center justify-end gap-1">
        {items.map((item) => (
          <DesktopMenuItem
            key={item.href}
            item={item}
            pathname={pathname}
            expanded={open === item.href}
            onOpen={() => setOpen(item.href)}
            onClose={() => setOpen((current) => (current === item.href ? null : current))}
          />
        ))}
      </ul>
    </nav>
  )
}

function MobileMenu({ items }: { items: NavItem[] }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const firstLinkRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    firstLinkRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border-control px-3 py-2 font-body text-body font-semibold text-foreground focus-visible:focus-ring"
      >
        <Icon icon={open ? X : Menu} decorative size="sm" />
        {open ? 'Cerrar menú' : 'Abrir menú'}
      </button>
      {open ? (
        <nav
          id="mobile-menu"
          aria-label="Menú principal móvil"
          className="absolute left-0 right-0 top-full z-30 max-h-[calc(100dvh-8rem)] overflow-y-auto border-b border-border bg-background p-4 shadow-md"
        >
          <ul className="flex flex-col gap-1">
            {items.map((item, index) => (
              <li key={item.href}>
                <Link
                  ref={index === 0 ? firstLinkRef : undefined}
                  href={item.href}
                  aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center rounded-md px-3 py-2 font-body text-body font-semibold text-foreground hover:bg-surface focus-visible:focus-ring"
                >
                  {item.label}
                </Link>
                {item.children === undefined ? null : (
                  <ul className="ml-3 border-l border-border pl-3">
                    {item.children.map((child) => (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          onClick={() => setOpen(false)}
                          className="flex min-h-11 items-center rounded-md px-3 py-2 font-body text-body text-foreground hover:bg-surface focus-visible:focus-ring"
                        >
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  )
}

export function SiteNavigation({ items }: { items: NavItem[] }) {
  return (
    <>
      <DesktopMenu items={items} />
      <MobileMenu items={items} />
    </>
  )
}
