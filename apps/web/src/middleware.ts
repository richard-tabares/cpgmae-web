import { NextResponse, type NextRequest } from 'next/server'
import { getWebEnv } from '@/lib/env'

type CachedRedirect = {
  toPath: string
  statusCode: 301 | 302 | 308
} | null

type CacheEntry = {
  value: CachedRedirect
  expiresAt: number
}

const TTL_MS = 5 * 60 * 1000
const MAX_ENTRIES = 500
const cache = new Map<string, CacheEntry>()

async function resolveRedirect(pathname: string): Promise<CachedRedirect> {
  const cached = cache.get(pathname)
  if (cached !== undefined && cached.expiresAt > Date.now()) return cached.value

  const env = getWebEnv()
  const url = new URL(`${env.API_INTERNAL_URL}/redirects/resolve`)
  url.searchParams.set('path', pathname)
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(2000),
  })

  if (response.status === 404) {
    cache.set(pathname, { value: null, expiresAt: Date.now() + TTL_MS })
    return null
  }
  if (!response.ok) throw new Error(`Redirect service responded ${response.status}`)

  const body = (await response.json()) as { data?: { toPath?: unknown; statusCode?: unknown } }
  const toPath = body.data?.toPath
  const statusCode = body.data?.statusCode
  if (
    typeof toPath !== 'string' ||
    (statusCode !== 301 && statusCode !== 302 && statusCode !== 308)
  ) {
    throw new Error('Invalid redirect payload')
  }

  if (cache.size >= MAX_ENTRIES) cache.clear()
  const value: CachedRedirect = { toPath, statusCode }
  cache.set(pathname, { value, expiresAt: Date.now() + TTL_MS })
  return value
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  if (pathname === '/error-servicio') return NextResponse.next()

  let redirect: CachedRedirect
  try {
    redirect = await resolveRedirect(pathname)
  } catch {
    // Si el servicio de redirecciones no responde, el portal sigue disponible y el
    // contenido desconocido termina en el 404 del catch-all.
    return NextResponse.next()
  }

  if (redirect === null) {
    const response = NextResponse.next()
    if (request.cookies.has('cpgmae.redirect-count')) {
      response.cookies.delete('cpgmae.redirect-count')
    }
    return response
  }

  const count = Number(request.cookies.get('cpgmae.redirect-count')?.value ?? '0')
  if (count >= 5) {
    return NextResponse.rewrite(new URL('/error-servicio?motivo=ciclo', request.url))
  }

  const destination = new URL(redirect.toPath, request.url)
  if (redirect.toPath.startsWith('/')) destination.search = search
  const response = NextResponse.redirect(destination, redirect.statusCode)
  response.cookies.set('cpgmae.redirect-count', String(count + 1), {
    path: '/',
    maxAge: 60,
    sameSite: 'lax',
  })
  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|api|bff|gestion|ingresar|restablecer-contrasena|sitemap.xml|robots.txt|favicon.ico|assets|error-servicio).*)',
  ],
}
