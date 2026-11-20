import { EventEmitter } from 'node:events'
import type { NextFunction, Request, Response } from 'express'
import { describe, expect, it, vi } from 'vitest'
import { createLogger } from '../../lib/logger.js'
import { createRequestLogger } from './request-logger.js'

function createLoggerWithLines() {
  const lines: string[] = []
  const logger = createLogger(
    { LOG_LEVEL: 'info', APP_VERSION: 'test' },
    {
      write(line: string): void {
        lines.push(line)
      },
    },
  )
  return { lines, logger }
}

describe('createRequestLogger', () => {
  it('registra el fin de la solicitud sin query string', () => {
    const { lines, logger } = createLoggerWithLines()
    const emitter = new EventEmitter()
    const response = Object.assign(emitter, { statusCode: 201 }) as unknown as Response
    const request = {
      requestId: '123e4567-e89b-42d3-a456-426614174000',
      method: 'GET',
      originalUrl: '/api/health?buscar=secreto',
    } as Request
    const next = vi.fn() as unknown as NextFunction

    createRequestLogger(logger)(request, response, next)

    const finish = emitter.listeners('finish')[0]
    expect(finish).toBeDefined()
    finish?.()

    const entry = JSON.parse(lines[0] ?? '{}') as Record<string, unknown>

    expect(next).toHaveBeenCalledOnce()
    expect(entry).toMatchObject({
      msg: 'request_completed',
      requestId: '123e4567-e89b-42d3-a456-426614174000',
      method: 'GET',
      path: '/api/health',
      status: 201,
    })
    expect(entry.durationMs).toEqual(expect.any(Number))
    expect(JSON.stringify(entry)).not.toContain('secreto')
  })
})
