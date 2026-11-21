import type { RequestHandler } from 'express'
import helmet from 'helmet'

const NO_STORE_PREFIXES = ['/api/auth', '/api/v1/auth', '/api/v1/security']

function matchesPrefix(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`)
}

export function createSecurityHeaders(): RequestHandler {
  const middleware = helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        baseUri: ["'none'"],
        frameAncestors: ["'none'"],
        formAction: ["'none'"],
      },
    },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    crossOriginResourcePolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    frameguard: { action: 'deny' },
    hsts: false,
  })

  return (request, response, next) => {
    response.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    )
    middleware(request, response, next)
  }
}

export function createNoStoreMiddleware(): RequestHandler {
  return (request, response, next) => {
    if (NO_STORE_PREFIXES.some((prefix) => matchesPrefix(request.path, prefix))) {
      response.setHeader('Cache-Control', 'no-store')
    }
    next()
  }
}
