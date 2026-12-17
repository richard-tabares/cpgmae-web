import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../../app.js'
import { loadEnv } from '../../config/env.js'
import { createContainer, type Container } from '../../container.js'
import { createFakeDatabase } from '../../db/test/fake-database.js'
import { AppError } from '../../http/errors/app-error.js'
import type { AuthContext, AuthContextService } from '../auth/auth-context.js'
import type { MediaService } from './media.service.js'

const MEDIA_ID = '223e4567-e89b-42d3-a456-426614174000'
const USER_ID = '123e4567-e89b-42d3-a456-426614174000'
let tempDir: string | null = null

async function uploadDir(): Promise<string> {
  tempDir ??= await mkdtemp(join(tmpdir(), 'cpgmae-media-routes-'))
  return tempDir
}

function context(permissions: string[] = ['media:read']): AuthContext {
  const now = Date.now()
  return {
    user: {
      id: USER_ID,
      name: 'Editor',
      email: 'editor@example.test',
      emailVerified: true,
      image: null,
      twoFactorEnabled: true,
    },
    session: {
      id: '323e4567-e89b-42d3-a456-426614174000',
      createdAt: new Date(now - 60_000),
      expiresAt: new Date(now + 60 * 60_000),
    },
    roles: ['editor'],
    permissions,
    mfaRequired: false,
    mustChangePassword: false,
  }
}

function authContextService(value: AuthContext | null): AuthContextService {
  return {
    fromHeaders: () => Promise.resolve(value),
    fromRequest: () => Promise.resolve(value),
  }
}

function createAppWith(service: Partial<MediaService>, value: AuthContext | null = context()) {
  const base = createContainer(
    loadEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      APP_VERSION: 'test',
      DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
      BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
    }),
    { database: createFakeDatabase() },
  )
  const container: Container = {
    ...base,
    authContextService: authContextService(value),
    mediaService: service as MediaService,
  }
  return createApp(container)
}

afterEach(async () => {
  if (tempDir !== null) await rm(tempDir, { recursive: true, force: true })
  tempDir = null
})

describe('rutas administrativas de medios', () => {
  it('descarga el archivo original con cabeceras de adjunto', async () => {
    const dir = await uploadDir()
    const path = join(dir, 'informe.pdf')
    await writeFile(path, '%PDF-1.4')
    const resolveAdminFile = vi.fn().mockResolvedValue({
      path,
      mimeType: 'application/pdf',
      downloadName: 'informe.pdf',
    })

    const response = await request(createAppWith({ resolveAdminFile })).get(
      `/api/v1/admin/media/${MEDIA_ID}/download`,
    )

    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toContain('application/pdf')
    expect(response.headers['content-disposition']).toBe('attachment; filename="informe.pdf"')
    expect(response.headers['cache-control']).toBe('private, no-store')
    expect(resolveAdminFile).toHaveBeenCalledWith(MEDIA_ID)
  })

  it('rechaza la descarga sin permiso media:read', async () => {
    const resolveAdminFile = vi.fn()
    const response = await request(
      createAppWith({ resolveAdminFile }, context(['media:write'])),
    ).get(`/api/v1/admin/media/${MEDIA_ID}/download`)

    expect(response.status).toBe(403)
    expect(resolveAdminFile).not.toHaveBeenCalled()
  })

  it('responde 401 sin sesión', async () => {
    const response = await request(createAppWith({}, null)).get(
      `/api/v1/admin/media/${MEDIA_ID}/download`,
    )
    expect(response.status).toBe(401)
  })

  it('responde 404 si el medio no existe', async () => {
    const resolveAdminFile = vi
      .fn()
      .mockRejectedValue(new AppError('NOT_FOUND', 'No se encontró el medio.'))
    const response = await request(createAppWith({ resolveAdminFile })).get(
      `/api/v1/admin/media/${MEDIA_ID}/download`,
    )

    expect(response.status).toBe(404)
  })
})
