import type { ApiClient } from '@cpgmae/api-client'
import { createBrowserApi } from '@/lib/api/client'
import { csrfHeaders, getCsrfToken } from '@/lib/api/csrf'

export type AdminMutation<T> = (
  api: ApiClient,
  headers: Record<string, string>,
) => Promise<T | null>

function isCsrfError(error: unknown): boolean {
  return error instanceof Error && /csrf/i.test(error.message)
}

async function execute<T>(run: AdminMutation<T>): Promise<T | null> {
  const api = createBrowserApi()
  const token = await getCsrfToken()
  return run(api, csrfHeaders(token))
}

export async function adminMutate<T>(run: AdminMutation<T>): Promise<T> {
  try {
    const result = await execute(run)
    if (result === null) {
      throw new Error('El servicio no devolvió datos.')
    }
    return result
  } catch (error) {
    if (!isCsrfError(error)) throw error
    const result = await execute(run)
    if (result === null) {
      throw new Error('El servicio no devolvió datos.')
    }
    return result
  }
}

export async function adminMutateVoid(run: AdminMutation<unknown>): Promise<void> {
  try {
    await execute(run)
  } catch (error) {
    if (!isCsrfError(error)) throw error
    await execute(run)
  }
}
