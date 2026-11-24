import { hasPermission } from '@/features/admin/permissions'
import { checkLinks, linkCheckResultSchema } from '@/features/admin/reports/link-checker'
import { getAdminSession } from '@/lib/auth/session'
import { getWebEnv } from '@/lib/env'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

function jsonError(code: string, message: string, status: number): Response {
  return Response.json({ error: { code, message } }, { status })
}

function isSameOrigin(request: Request, siteUrl: string): boolean {
  const origin = request.headers.get('origin')
  const referer = request.headers.get('referer')
  try {
    const expected = new URL(siteUrl).origin
    if (origin !== null) return new URL(origin).origin === expected
    if (referer !== null) return new URL(referer).origin === expected
    return false
  } catch {
    return false
  }
}

export async function POST(request: Request): Promise<Response> {
  const env = getWebEnv()
  if (!isSameOrigin(request, env.SITE_URL)) {
    return jsonError('FORBIDDEN', 'El origen de la solicitud no es válido.', 403)
  }

  const session = await getAdminSession()
  if (session === null) {
    return jsonError('UNAUTHORIZED', 'La sesión expiró. Inicia sesión de nuevo.', 401)
  }
  if (!hasPermission(session, 'reports:read')) {
    return jsonError('FORBIDDEN', 'No tienes permisos para verificar enlaces.', 403)
  }

  try {
    const result = await checkLinks({ baseUrl: env.SITE_URL })
    return Response.json(linkCheckResultSchema.parse(result))
  } catch {
    return jsonError(
      'LINK_CHECK_FAILED',
      'No fue posible verificar los enlaces. Revisa la conexión e inténtalo de nuevo.',
      503,
    )
  }
}
