import type { CsrfService, CsrfToken } from '../../http/security/csrf.js'

export type SecurityService = {
  issueCsrf: (existingToken: string | null) => CsrfToken
}

export function createSecurityService({ csrf }: { csrf: CsrfService }): SecurityService {
  return {
    issueCsrf: (existingToken) => {
      if (existingToken !== null) {
        const verification = csrf.verify(existingToken)
        if (verification.valid) {
          return { token: existingToken, expiresAt: verification.expiresAt }
        }
      }
      return csrf.issue()
    },
  }
}
