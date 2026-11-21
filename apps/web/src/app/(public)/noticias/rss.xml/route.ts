import { getWebEnv } from '@/lib/env'

export async function GET() {
  const env = getWebEnv()
  const response = await fetch(`${env.API_INTERNAL_URL}/news/rss.xml`, {
    next: { revalidate: 300, tags: ['content', 'news'] },
  })
  const body = await response.text()
  return new Response(body, {
    status: response.status,
    headers: {
      'content-type': 'application/rss+xml; charset=utf-8',
      'cache-control': 'public, max-age=300, s-maxage=300',
    },
  })
}
