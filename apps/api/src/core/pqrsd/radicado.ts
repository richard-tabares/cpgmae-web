import { createHash, randomInt, timingSafeEqual } from 'node:crypto'

export const CONSULT_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const CONSULT_CODE_LENGTH = 16

export function radicadoPrefix(year: number): string {
  return `PQRSD-${year}-`
}

export function formatRadicado(year: number, sequence: number): string {
  return `${radicadoPrefix(year)}${String(sequence).padStart(6, '0')}`
}

export function radicadoYear(date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
    }).format(date),
  )
}

export function generateConsultCode(length = CONSULT_CODE_LENGTH): string {
  let code = ''
  for (let index = 0; index < length; index += 1) {
    code += CONSULT_CODE_ALPHABET[randomInt(0, CONSULT_CODE_ALPHABET.length)]
  }
  return code
}

export function normalizeRadicado(value: string): string {
  return value.trim().toUpperCase()
}

export function normalizeConsultCode(value: string): string {
  return value.trim().toUpperCase()
}

export function safeConsultCodeEquals(expected: string, provided: string | undefined): boolean {
  const expectedHash = createHash('sha256').update(normalizeConsultCode(expected)).digest()
  const providedHash = createHash('sha256')
    .update(normalizeConsultCode(provided ?? ''))
    .digest()
  return timingSafeEqual(expectedHash, providedHash)
}
