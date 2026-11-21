import type { Metadata } from 'next'
import { APP_DESCRIPTION, APP_NAME } from '@/lib/app-info'
import { getWebEnv } from '@/lib/env'

export type MetadataInput = {
  title: string
  description?: string | null
  path: string
  image?: string | null
  noIndex?: boolean
}

export function absoluteUrl(path: string): string {
  return new URL(path, getWebEnv().SITE_URL).toString()
}

export function buildMetadata({
  title,
  description,
  path,
  image,
  noIndex = false,
}: MetadataInput): Metadata {
  const resolvedDescription =
    description !== null && description !== undefined && description.trim().length > 0
      ? description
      : APP_DESCRIPTION
  const url = absoluteUrl(path)
  const imageUrl = image === null || image === undefined ? undefined : absoluteUrl(image)

  return {
    title,
    description: resolvedDescription,
    alternates: { canonical: url },
    robots: noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description: resolvedDescription,
      url,
      siteName: APP_NAME,
      locale: 'es_CO',
      type: 'website',
      images: imageUrl === undefined ? undefined : [{ url: imageUrl }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: resolvedDescription,
      images: imageUrl === undefined ? undefined : [imageUrl],
    },
  }
}
