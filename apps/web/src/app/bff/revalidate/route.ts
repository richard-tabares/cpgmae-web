import { timingSafeEqual } from 'node:crypto'
import { revalidatePath, revalidateTag } from 'next/cache'
import { getWebEnv } from '@/lib/env'
import { revalidateRequestSchema } from '@/lib/api/revalidation'

function isSecretValid(received: string, expected: string): boolean {
  const receivedBuffer = Buffer.from(received)
  const expectedBuffer = Buffer.from(expected)
  if (receivedBuffer.length !== expectedBuffer.length) return false
  return timingSafeEqual(receivedBuffer, expectedBuffer)
}

export async function POST(request: Request) {
  const env = getWebEnv()
  const secret = request.headers.get('x-revalidate-secret')
  if (secret === null || !isSecretValid(secret, env.REVALIDATE_SECRET)) {
    return Response.json(
      { error: { code: 'UNAUTHORIZED', message: 'Secreto inválido.' } },
      { status: 401 },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Cuerpo inválido.' } },
      { status: 422 },
    )
  }

  const parsed = revalidateRequestSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Rutas inválidas.',
          details: parsed.error.issues,
        },
      },
      { status: 422 },
    )
  }

  try {
    revalidateTag('content', { expire: 0 })
    for (const path of parsed.data.paths) {
      revalidatePath(path)
    }
    revalidatePath('/sitemap.xml')
    return Response.json({ revalidated: true, paths: parsed.data.paths })
  } catch {
    return Response.json(
      { error: { code: 'INTERNAL_ERROR', message: 'No fue posible revalidar.' } },
      { status: 500 },
    )
  }
}
