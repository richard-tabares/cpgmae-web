import { describe, expect, it } from 'vitest'
import { createLogger } from './logger.js'

function createDestination() {
  const lines: string[] = []
  return {
    lines,
    destination: {
      write(line: string): void {
        lines.push(line)
      },
    },
  }
}

describe('createLogger', () => {
  it('incluye servicio y versión y redacta secretos', () => {
    const { lines, destination } = createDestination()
    const logger = createLogger({ LOG_LEVEL: 'info', APP_VERSION: '1.2.3' }, destination)

    logger.info(
      {
        password: 'secreto',
        auth: { token: 'token-secreto' },
        metadata: { secret: 'valor-secreto' },
      },
      'prueba',
    )

    const entry = JSON.parse(lines[0] ?? '{}') as Record<string, unknown>

    expect(entry.service).toBe('cpgmae-api')
    expect(entry.version).toBe('1.2.3')
    expect(entry.password).toBe('[REDACTED]')
    expect(entry.auth).toEqual({ token: '[REDACTED]' })
    expect(entry.metadata).toEqual({ secret: '[REDACTED]' })
  })

  it('respeta el nivel silent', () => {
    const { lines, destination } = createDestination()
    const logger = createLogger({ LOG_LEVEL: 'silent', APP_VERSION: '0.0.0' }, destination)

    logger.info('no debe registrarse')

    expect(lines).toHaveLength(0)
  })
})
