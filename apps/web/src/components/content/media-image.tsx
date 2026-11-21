import Image from 'next/image'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { mediaUrl, thumbnailUrl } from '@/lib/media'

export function MediaImage({
  mediaId,
  alt,
  size = 768,
  className,
  priority = false,
}: {
  mediaId: string | null | undefined
  alt: string
  size?: 320 | 768 | 1280
  className?: string
  priority?: boolean
}) {
  if (mediaId === null || mediaId === undefined) {
    return <div aria-hidden="true" className={cn('h-full w-full bg-surface', className)} />
  }

  return (
    <Image
      src={thumbnailUrl(mediaId, size)}
      alt={alt}
      width={1280}
      height={720}
      unoptimized
      priority={priority}
      className={cn('h-full w-full object-cover', className)}
    />
  )
}

export function MediaFileLink({
  mediaId,
  children,
  className,
}: {
  mediaId: string
  children: ReactNode
  className?: string
}) {
  return (
    <a href={mediaUrl(mediaId)} className={className} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}
