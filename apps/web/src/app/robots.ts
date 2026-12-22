import type { MetadataRoute } from 'next'
import { absoluteUrl } from '@/lib/seo/metadata'

export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/gestion', '/api', '/bff', '/buscar'],
      },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
  }
}
