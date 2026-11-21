import type { ReactNode } from 'react'

export type AccordionItem = {
  id: string
  title: string
  content: ReactNode
}

export function Accordion({ items }: { items: AccordionItem[] }) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((item) => (
        <details
          key={item.id}
          className="rounded-md border border-border bg-background px-4 py-2"
        >
          <summary className="cursor-pointer font-body text-body font-semibold text-foreground focus-visible:focus-ring">
            {item.title}
          </summary>
          <div className="pt-3 font-body text-body text-foreground">{item.content}</div>
        </details>
      ))}
    </div>
  )
}
