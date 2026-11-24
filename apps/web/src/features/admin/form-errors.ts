import { HttpApiError } from '@cpgmae/api-client'

type ValidationIssue = { path: string; message: string }

export function getFieldErrors(error: unknown): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!(error instanceof HttpApiError)) return errors

  const details = error.details as { issues?: ValidationIssue[] } | null | undefined
  for (const issue of details?.issues ?? []) {
    if (issue.path.length > 0) {
      errors[issue.path] = issue.message
    }
  }
  return errors
}

export function getFormError(error: unknown): string | null {
  if (error instanceof HttpApiError) {
    const errors = getFieldErrors(error)
    if (Object.keys(errors).length > 0) return null
    return error.message
  }
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}
