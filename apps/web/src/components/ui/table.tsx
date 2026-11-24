import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/cn'

export type TableProps = ComponentPropsWithoutRef<'table'> & {
  caption: string
  captionClassName?: string
}

export function Table({ caption, captionClassName, className, children, ...props }: TableProps) {
  return (
    <div
      className="w-full overflow-x-auto rounded-md border border-border focus-visible:focus-ring"
      role="region"
      aria-label={caption}
      tabIndex={0}
    >
      <table className={cn('w-full border-collapse font-body text-body', className)} {...props}>
        <caption className={cn('sr-only', captionClassName)}>{caption}</caption>
        {children}
      </table>
    </div>
  )
}

export function TableHead({ className, ...props }: ComponentPropsWithoutRef<'thead'>) {
  return <thead className={cn('bg-surface', className)} {...props} />
}

export function TableBody({ className, ...props }: ComponentPropsWithoutRef<'tbody'>) {
  return <tbody className={cn('divide-y divide-border', className)} {...props} />
}

export function TableRow({ className, ...props }: ComponentPropsWithoutRef<'tr'>) {
  return <tr className={cn('align-top', className)} {...props} />
}

export function TableHeaderCell({ className, ...props }: ComponentPropsWithoutRef<'th'>) {
  return (
    <th
      scope="col"
      className={cn(
        'px-3 py-2 text-left font-body text-body font-semibold text-foreground',
        className,
      )}
      {...props}
    />
  )
}

export function TableCell({ className, ...props }: ComponentPropsWithoutRef<'td'>) {
  return (
    <td className={cn('px-3 py-2 font-body text-body text-foreground', className)} {...props} />
  )
}

export function TableCaption({ className, ...props }: ComponentPropsWithoutRef<'caption'>) {
  return <caption className={cn('sr-only', className)} {...props} />
}
