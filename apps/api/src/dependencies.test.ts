import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import { fileTypeFromBuffer } from 'file-type'
import helmet from 'helmet'
import multer from 'multer'
import { PgBoss } from 'pg-boss'
import { Resend } from 'resend'
import sanitizeHtml from 'sanitize-html'
import { createDocument } from 'zod-openapi'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)

describe('dependencias del backend', () => {
  it('resuelve las dependencias HTTP y de seguridad', () => {
    expect(typeof cookieParser).toBe('function')
    expect(typeof helmet).toBe('function')
    expect(typeof rateLimit).toBe('function')
    expect(typeof multer).toBe('function')
    expect(typeof sanitizeHtml).toBe('function')
    expect(typeof createDocument).toBe('function')
  })

  it('resuelve las dependencias de archivos y correo', () => {
    expect(typeof sharp).toBe('function')
    expect(typeof fileTypeFromBuffer).toBe('function')
    expect(typeof Resend).toBe('function')
  })

  it('resuelve la dependencia de colas', () => {
    expect(typeof PgBoss).toBe('function')
  })

  it('resuelve el bundle de Redoc para la documentación', () => {
    expect(existsSync(require.resolve('redoc/bundles/redoc.standalone.js'))).toBe(true)
  })
})
