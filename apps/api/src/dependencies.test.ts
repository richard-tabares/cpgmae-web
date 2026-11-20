import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import { fileTypeFromBuffer } from 'file-type'
import helmet from 'helmet'
import multer from 'multer'
import nodemailer from 'nodemailer'
import { PgBoss } from 'pg-boss'
import sanitizeHtml from 'sanitize-html'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'

describe('dependencias del backend', () => {
  it('resuelve las dependencias HTTP y de seguridad', () => {
    expect(typeof cookieParser).toBe('function')
    expect(typeof helmet).toBe('function')
    expect(typeof rateLimit).toBe('function')
    expect(typeof multer).toBe('function')
    expect(typeof sanitizeHtml).toBe('function')
  })

  it('resuelve las dependencias de archivos y correo', () => {
    expect(typeof sharp).toBe('function')
    expect(typeof fileTypeFromBuffer).toBe('function')
    expect(typeof nodemailer.createTransport).toBe('function')
  })

  it('resuelve la dependencia de colas', () => {
    expect(typeof PgBoss).toBe('function')
  })
})
