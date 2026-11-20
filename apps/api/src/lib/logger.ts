import pino from 'pino'
import type { DestinationStream, Logger } from 'pino'
import { SERVICE_NAME } from '../app-info.js'
import type { Env } from '../config/env.js'

export function createLogger(
  env: Pick<Env, 'LOG_LEVEL' | 'APP_VERSION'>,
  destination?: DestinationStream,
): Logger {
  return pino(
    {
      level: env.LOG_LEVEL,
      base: { service: SERVICE_NAME, version: env.APP_VERSION },
      timestamp: pino.stdTimeFunctions.isoTime,
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'res.headers["set-cookie"]',
          'password',
          '*.password',
          'token',
          '*.token',
          'secret',
          '*.secret',
        ],
        censor: '[REDACTED]',
      },
    },
    destination,
  )
}
