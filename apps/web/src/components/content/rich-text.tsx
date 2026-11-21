import { cn } from '@/lib/cn'

export function RichText({ html, className }: { html: string; className?: string }) {
  return (
    <div
      className={cn('rich-text max-w-measure font-body text-body text-foreground', className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
