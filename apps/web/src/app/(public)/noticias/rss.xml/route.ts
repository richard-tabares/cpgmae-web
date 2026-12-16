import { getWebEnv } from '@/lib/env'

export const dynamic = 'force-dynamic'

export async function GET() {
  const env = getWebEnv()
  const response = await fetch(`${env.API_INTERNAL_URL}/news/rss.xml`, {
    cache: 'no-store',
  })
  const body = await response.text()
  return new Response(body, {
    status: response.status,
    headers: {
      'content-type': 'application/rss+xml; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}
