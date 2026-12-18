import type { Logger } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import { createPqrsdService } from './pqrsd-public.service.js'

function submission(overrides: Record<string, unknown> = {}) {
  return {
    type: 'peticion' as const,
    isAnonymous: false,
    requesterName: 'Ana Pérez',
    requesterEmail: 'ana@example.test',
    subject: 'Solicitud de información',
    body: 'Solicito conocer el avance del programa institucional.',
    consent: true as const,
    ...overrides,
  }
}

function repository(overrides: Record<string, unknown> = {}) {
  return {
    createSubmission: vi.fn(() =>
      Promise.resolve({
        id: '01900000-0000-7000-8000-000000000001',
        radicado: 'PQRSD-2026-000002',
        consultCode: 'ABCDEFGHJKLMNPQR',
        dueAt: new Date('2026-02-21T04:59:59.999Z'),
      }),
    ),
    findByRadicado: vi.fn(() => Promise.resolve(undefined)),
    publicMessages: vi.fn(() => Promise.resolve([])),
    publicHistory: vi.fn(() => Promise.resolve([])),
    publicAttachments: vi.fn(() => Promise.resolve([])),
    findPublicAttachment: vi.fn(() => Promise.resolve(undefined)),
    ...overrides,
  }
}

function logger() {
  return { warn: vi.fn() } as unknown as Logger
}

describe('servicio PQRSD público', () => {
  it('radica y mantiene la radicación aunque falle el encolado del acuse', async () => {
    const repo = repository()
    const warn = vi.fn()
    const service = createPqrsdService({
      repository: repo,
      jobQueue: {
        enqueueEmail: () => Promise.reject(new Error('cola caída')),
      },
      logger: { warn } as unknown as Logger,
      uploadDir: '/tmp/cpgmae-pqrsd-unit',
      siteUrl: 'https://example.test',
    })

    const receipt = await service.submit(submission(), [])
    expect(receipt.radicado).toBe('PQRSD-2026-000002')
    expect(receipt.consultCode).toHaveLength(16)
    expect(repo.createSubmission).toHaveBeenCalledWith(
      expect.objectContaining({
        isAnonymous: false,
        requesterEmail: 'ana@example.test',
        responseChannel: 'email',
      }),
    )
    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ radicado: 'PQRSD-2026-000002' }),
      'pqrsd_ack_enqueue_failed',
    )
  })

  it('rechaza más de tres adjuntos antes de tocar la base de datos', async () => {
    const repo = repository()
    const service = createPqrsdService({
      repository: repo,
      jobQueue: { enqueueEmail: () => Promise.resolve() },
      logger: logger(),
      uploadDir: '/tmp/cpgmae-pqrsd-unit',
      siteUrl: 'https://example.test',
    })

    await expect(
      service.submit(
        submission(),
        [1, 2, 3, 4].map((index) => ({
          buffer: Buffer.from(`archivo ${index}`),
          originalName: `${index}.pdf`,
          mimeType: 'application/pdf',
        })),
      ),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    expect(repo.createSubmission).not.toHaveBeenCalled()
  })

  it('rechaza tipos de adjunto no permitidos', async () => {
    const repo = repository()
    const service = createPqrsdService({
      repository: repo,
      jobQueue: { enqueueEmail: () => Promise.resolve() },
      logger: logger(),
      uploadDir: '/tmp/cpgmae-pqrsd-unit',
      siteUrl: 'https://example.test',
    })

    await expect(
      service.submit(submission(), [
        {
          buffer: Buffer.from('texto plano'),
          originalName: 'nota.txt',
          mimeType: 'text/plain',
        },
      ]),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    expect(repo.createSubmission).not.toHaveBeenCalled()
  })

  it('rechaza adjuntos que no sean PDF, JPG o PNG', async () => {
    const repo = repository()
    const service = createPqrsdService({
      repository: repo,
      jobQueue: { enqueueEmail: () => Promise.resolve() },
      logger: logger(),
      uploadDir: '/tmp/cpgmae-pqrsd-unit',
      siteUrl: 'https://example.test',
    })

    await expect(
      service.submit(submission(), [
        {
          buffer: Buffer.from(
            'UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoBAAEAAUAmJaACdLoB+AADsAD+8ut//NgVzXPv9//S4P0uD9Lg/9KQAAA=',
            'base64',
          ),
          originalName: 'imagen.webp',
          mimeType: 'image/webp',
        },
      ]),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Solo se permiten adjuntos PDF, JPG o PNG.',
    })
    expect(repo.createSubmission).not.toHaveBeenCalled()
  })

  it('oculta si falló el radicado o el código', async () => {
    const service = createPqrsdService({
      repository: repository(),
      jobQueue: { enqueueEmail: () => Promise.resolve() },
      logger: logger(),
      uploadDir: '/tmp/cpgmae-pqrsd-unit',
      siteUrl: 'https://example.test',
    })

    await expect(service.getPublic('PQRSD-2026-000001', { code: 'X' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'No se encontró la PQRSD.',
    })
  })

  it('mapea la consulta pública y elige la última respuesta pública', async () => {
    const service = createPqrsdService({
      repository: repository({
        findByRadicado: () =>
          Promise.resolve({
            id: '01900000-0000-7000-8000-000000000001',
            radicado: 'PQRSD-2026-000001',
            consultCode: 'ABCDEFGHJKLMNPQR',
            type: 'peticion',
            subject: 'Solicitud',
            status: 'respondida',
            receivedAt: new Date('2026-02-01T13:00:00.000Z'),
            dueAt: new Date('2026-02-10T00:00:00.000Z'),
            respondedAt: new Date('2026-02-09T00:00:00.000Z'),
            closedAt: null,
          }),
        publicMessages: () =>
          Promise.resolve([
            {
              id: '01900000-0000-7000-8000-000000000002',
              direction: 'inbound',
              body: 'Mensaje inicial.',
              createdAt: new Date('2026-02-01T13:00:00.000Z'),
            },
            {
              id: '01900000-0000-7000-8000-000000000003',
              direction: 'outbound',
              body: 'Respuesta pública.',
              createdAt: new Date('2026-02-09T00:00:00.000Z'),
            },
          ]),
        publicHistory: () =>
          Promise.resolve([
            {
              fromStatus: null,
              toStatus: 'radicada',
              changedAt: new Date('2026-02-01T13:00:00.000Z'),
            },
          ]),
        publicAttachments: () =>
          Promise.resolve([
            {
              id: '01900000-0000-7000-8000-000000000004',
              originalName: 'soporte.pdf',
              mimeType: 'application/pdf',
              sizeBytes: 100,
              createdAt: new Date('2026-02-01T13:00:00.000Z'),
            },
          ]),
      }),
      jobQueue: { enqueueEmail: () => Promise.resolve() },
      logger: logger(),
      uploadDir: '/tmp/cpgmae-pqrsd-unit',
      siteUrl: 'https://example.test',
    })

    const result = await service.getPublic(' pqrsd-2026-000001 ', {
      code: 'abcdefghjklmnpqr',
    })
    expect(result.status).toBe('respondida')
    expect(result.response?.body).toBe('Respuesta pública.')
    expect(result.messages).toHaveLength(2)
    expect(result.history[0]?.toStatus).toBe('radicada')
    expect(result.attachments[0]?.originalName).toBe('soporte.pdf')
  })
})
