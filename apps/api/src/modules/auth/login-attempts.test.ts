import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Logger } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import type * as schema from '../../db/schema/index.js'
import { createLoginAttemptsService } from './login-attempts.js'

function logger() {
  return { error: vi.fn() } as unknown as Logger
}

function serviceWith({
  success,
  failures,
  insertError,
}: {
  success?: { createdAt: Date }
  failures?: { id: string }[]
  insertError?: Error
}) {
  const values = insertError
    ? vi.fn(() => Promise.reject(insertError))
    : vi.fn(() => Promise.resolve())
  const insert = vi.fn(() => ({ values }))
  let select = 0
  const db = {
    insert,
    select: vi.fn(() => {
      select += 1
      if (select % 2 === 1) {
        return {
          from: () => ({
            where: () => ({
              orderBy: () => ({
                limit: () => Promise.resolve(success === undefined ? [] : [success]),
              }),
            }),
          }),
        }
      }
      return {
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve(failures ?? []),
          }),
        }),
      }
    }),
  } as unknown as NodePgDatabase<typeof schema>
  const log = logger()
  return {
    service: createLoginAttemptsService({
      db,
      logger: log,
      now: () => new Date('2026-11-20T12:00:00Z'),
    }),
    values,
    log,
  }
}

describe('servicio de intentos de login', () => {
  it('registra el intento normalizado y truncado', async () => {
    const { service, values } = serviceWith({})
    await service.record({
      email: '  Usuario@Example.Test  ',
      userId: 'user-1',
      ipAddress: '1'.repeat(60),
      userAgent: 'a'.repeat(600),
      successful: true,
    })

    expect(values).toHaveBeenCalledWith({
      email: 'usuario@example.test',
      userId: 'user-1',
      ipAddress: '1'.repeat(45),
      userAgent: 'a'.repeat(512),
      successful: true,
    })
  })

  it('captura y registra fallos de inserción', async () => {
    const { service, log } = serviceWith({ insertError: new Error('db down') })
    await expect(
      service.record({
        email: 'user@example.test',
        ipAddress: '127.0.0.1',
        userAgent: null,
        successful: false,
      }),
    ).resolves.toBeUndefined()
    expect(log.error).toHaveBeenCalled()
  })

  it('bloquea al alcanzar el máximo sin éxito previo', async () => {
    const { service } = serviceWith({ failures: [{ id: '1' }, { id: '2' }] })
    await expect(
      service.getLockout({
        email: 'USER@example.test',
        ipAddress: '127.0.0.1',
        windowMs: 900_000,
        max: 2,
      }),
    ).resolves.toEqual({ locked: true, retryAfterSeconds: 900 })
  })

  it('no bloquea por debajo del máximo y cuenta desde el último éxito', async () => {
    const { service } = serviceWith({
      success: { createdAt: new Date('2026-11-20T10:00:00Z') },
      failures: [{ id: '1' }],
    })
    await expect(
      service.getLockout({
        email: 'user@example.test',
        ipAddress: null,
        windowMs: 900_000,
        max: 5,
      }),
    ).resolves.toEqual({ locked: false, retryAfterSeconds: 900 })
  })

  it('propaga errores de consulta para fallar cerrado', async () => {
    const db = {
      select: vi.fn(() => ({
        from: () => ({
          where: () => ({
            orderBy: () => ({
              limit: () => Promise.reject(new Error('db down')),
            }),
          }),
        }),
      })),
    } as unknown as NodePgDatabase<typeof schema>
    const service = createLoginAttemptsService({ db, logger: logger() })

    await expect(
      service.getLockout({
        email: 'user@example.test',
        ipAddress: '127.0.0.1',
        windowMs: 900_000,
        max: 5,
      }),
    ).rejects.toThrow('db down')
  })
})
