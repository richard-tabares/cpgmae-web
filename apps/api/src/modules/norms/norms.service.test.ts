/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it, vi } from 'vitest'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import { createNormsService } from './norms.service.js'

const NORM_ID = '123e4567-e89b-42d3-a456-426614174000'
const MEDIA_ID = '423e4567-e89b-42d3-a456-426614174000'
const PROJECT_ID = '223e4567-e89b-42d3-a456-426614174000'
const COMMENT_ID = '323e4567-e89b-42d3-a456-426614174000'
const actor = { userId: '523e4567-e89b-42d3-a456-426614174000' }

function offset(days: number): string {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function normRow(overrides: Record<string, unknown> = {}) {
  return {
    id: NORM_ID,
    type: 'ley',
    number: '123',
    year: 2026,
    issuingEntity: 'Entidad',
    epigraph: 'Norma',
    summary: null,
    validityStatus: 'vigente',
    publicationDate: '2026-01-01',
    officialUrl: null,
    mediaId: null,
    slug: 'norma',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function commentRow(overrides: Record<string, unknown> = {}) {
  return {
    id: COMMENT_ID,
    normId: NORM_ID,
    parentId: PROJECT_ID,
    commentType: 'comentario',
    title: null,
    authorName: 'Ciudadanía',
    authorEmail: 'ciudadania@example.test',
    body: 'Comentario',
    status: 'pendiente',
    moderatedBy: null,
    moderatedAt: null,
    commentPeriodStart: offset(-1),
    commentPeriodEnd: offset(1),
    mediaId: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  }
}

function setup() {
  let norm: Record<string, unknown> = normRow()
  let project: Record<string, unknown> = commentRow({
    id: PROJECT_ID,
    parentId: null,
    commentType: 'proyecto_normativo',
    title: 'Proyecto',
    body: 'Consulta',
    status: 'aprobado',
  })
  const comments: Record<string, unknown>[] = []
  const repository = {
    list: vi.fn(async () => ({ rows: [norm], total: 1 })),
    findById: vi.fn(async (): Promise<Record<string, unknown> | undefined> => norm),
    findBySlug: vi.fn(async (): Promise<Record<string, unknown> | undefined> => norm),
    normExists: vi.fn(async () => false),
    slugExists: vi.fn(async () => false),
    isUrlReserved: vi.fn(async () => false),
    create: vi.fn(async (values: Record<string, unknown>) => {
      norm = normRow(values)
      return norm
    }),
    update: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      norm = { ...norm, ...patch }
      return norm
    }),
    softDelete: vi.fn(async () => {
      norm = { ...norm, deletedAt: new Date() }
      return norm
    }),
    restore: vi.fn(async () => {
      norm = { ...norm, deletedAt: null }
      return norm
    }),
    hardDelete: vi.fn(async () => norm),
    countComments: vi.fn(async () => 0),
    createRedirect: vi.fn(async () => undefined),
    findCommentById: vi.fn(async (id: string): Promise<Record<string, unknown> | undefined> => {
      if (id === project.id) return project
      return comments.find((comment) => comment.id === id)
    }),
    listComments: vi.fn(async () => ({ rows: [project, ...comments], total: 1 + comments.length })),
    createComment: vi.fn(async (values: Record<string, unknown>) => {
      const row = commentRow(
        values.commentType === 'proyecto_normativo'
          ? { id: PROJECT_ID, ...values }
          : { id: COMMENT_ID, ...values },
      )
      if (row.commentType === 'proyecto_normativo') project = row
      else comments.push(row)
      return row
    }),
    updateComment: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
      const row = comments[0]
      if (row === undefined) return undefined
      Object.assign(row, patch)
      return row
    }),
    findProjectForNorm: vi.fn(async () => project),
    approvedComments: vi.fn(async () =>
      comments.filter((comment) => comment.status === 'aprobado'),
    ),
  }
  const mediaService = {
    findById: vi.fn(async () => ({ id: MEDIA_ID, kind: 'document' })),
    setVisibility: vi.fn(async () => undefined),
  }
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService
  const service = createNormsService({
    repository: repository as never,
    mediaService: mediaService as unknown as MediaService,
    audit,
  })
  return { service, repository, mediaService, comments }
}

const input = {
  type: 'ley' as const,
  number: '123',
  year: 2026,
  issuingEntity: 'Entidad',
  epigraph: 'Norma',
  publicationDate: '2026-01-01',
  slug: 'norma',
}

describe('servicio de normas', () => {
  it('crea normas y publica su documento', async () => {
    const { service, mediaService } = setup()
    await expect(service.create({ ...input, mediaId: MEDIA_ID }, actor)).resolves.toMatchObject({
      url: '/normatividad/norma',
    })
    expect(mediaService.setVisibility).toHaveBeenCalledWith(MEDIA_ID, 'public')
  })

  it('exige enlace oficial o archivo al crear', async () => {
    const { service } = setup()
    await expect(service.create(input, actor)).rejects.toThrow('enlace oficial')
  })

  it('rechaza duplicados, URLs y medios inválidos', async () => {
    const { service, repository, mediaService } = setup()
    repository.normExists.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('ya existe')
    repository.slugExists.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('slug')
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.create(input, actor)).rejects.toThrow('reservada')
    mediaService.findById.mockResolvedValueOnce({ id: MEDIA_ID, kind: 'image' })
    await expect(service.create({ ...input, mediaId: MEDIA_ID }, actor)).rejects.toThrow(
      'documento',
    )
  })

  it('actualiza con 301, elimina y restaura con reserva de URL', async () => {
    const { service, repository } = setup()
    await expect(service.update(NORM_ID, { slug: 'norma-2' }, actor)).resolves.toMatchObject({
      slug: 'norma-2',
    })
    expect(repository.createRedirect).toHaveBeenCalledWith(
      '/normatividad/norma',
      '/normatividad/norma-2',
    )
    repository.normExists.mockResolvedValueOnce(true)
    await expect(service.update(NORM_ID, { number: '999' }, actor)).rejects.toThrow('ya existe')
    await expect(service.delete(NORM_ID, actor)).resolves.toBeUndefined()
    await expect(service.restore(NORM_ID, actor)).resolves.toMatchObject({ id: NORM_ID })
    repository.findById.mockResolvedValueOnce(normRow({ deletedAt: new Date() }))
    repository.isUrlReserved.mockResolvedValueOnce(true)
    await expect(service.restore(NORM_ID, actor)).rejects.toThrow('reasignada')
  })

  it('abre periodos, registra comentarios pendientes y los modera', async () => {
    const { service } = setup()
    const project = await service.createProject(
      {
        commentType: 'proyecto_normativo',
        normId: NORM_ID,
        title: 'Proyecto',
        body: 'Consulta',
        commentPeriodStart: offset(-1),
        commentPeriodEnd: offset(1),
      },
      actor,
    )
    const pending = await service.createPublicComment({
      parentId: project.id,
      authorName: 'Ciudadanía',
      authorEmail: 'ciudadania@example.test',
      body: 'Comentario',
    })
    expect(pending).not.toHaveProperty('authorEmail')
    expect((await service.publicComments('norma')).comments).toHaveLength(0)
    await expect(
      service.moderate(pending.id, { status: 'aprobado' }, actor),
    ).resolves.toMatchObject({ status: 'aprobado', moderatedBy: actor.userId })
    const published = await service.publicComments('norma')
    expect(published.comments).toHaveLength(1)
    expect(published.comments[0]).not.toHaveProperty('authorEmail')
    await expect(service.moderate(pending.id, { status: 'rechazado' }, actor)).rejects.toThrow(
      'ya fue moderado',
    )
  })

  it('rechaza periodos inválidos o cerrados y proyectos inexistentes', async () => {
    const { service, repository } = setup()
    await expect(
      service.createProject(
        {
          commentType: 'proyecto_normativo',
          normId: NORM_ID,
          title: 'Proyecto',
          body: 'Consulta',
          commentPeriodStart: '2026-02-01',
          commentPeriodEnd: '2026-01-01',
        },
        actor,
      ),
    ).rejects.toThrow('posterior')
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(
      service.createProject(
        {
          commentType: 'proyecto_normativo',
          normId: NORM_ID,
          title: 'Proyecto',
          body: 'Consulta',
          commentPeriodStart: '2026-01-01',
          commentPeriodEnd: '2026-01-31',
        },
        actor,
      ),
    ).rejects.toThrow('no existe')
    repository.findCommentById.mockResolvedValueOnce(
      commentRow({
        parentId: null,
        commentType: 'proyecto_normativo',
        commentPeriodStart: '2020-01-01',
        commentPeriodEnd: '2020-01-31',
      }),
    )
    await expect(
      service.createPublicComment({
        parentId: COMMENT_ID,
        authorName: 'Ciudadanía',
        authorEmail: 'ciudadania@example.test',
        body: 'Fuera',
      }),
    ).rejects.toThrow('cerrado')
  })

  it('lista administración y consulta norma inexistente', async () => {
    const { service, repository } = setup()
    expect((await service.listAdmin({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    expect((await service.listPublic({ page: 1, pageSize: 20 })).items).toHaveLength(1)
    repository.findById.mockResolvedValueOnce(undefined)
    await expect(service.getById(NORM_ID)).rejects.toThrow('No se encontró')
    repository.findBySlug.mockResolvedValueOnce(undefined)
    await expect(service.getBySlug('no-existe')).rejects.toThrow('No se encontró')
    repository.findBySlug.mockResolvedValueOnce(undefined)
    await expect(service.publicComments('no-existe')).rejects.toThrow('No se encontró')
  })

describe('servicio de normas — eliminación definitiva', () => {
  it('bloquea normas con comentarios y purga las demás retiradas', async () => {
    const { service, repository } = setup()
    repository.findById.mockResolvedValueOnce(normRow({ deletedAt: new Date() }))
    repository.countComments?.mockResolvedValueOnce(1)
    await expect(service.permanentDelete(NORM_ID, actor)).rejects.toThrow('comentarios')

    repository.findById.mockResolvedValueOnce(normRow({ deletedAt: new Date() }))
    repository.countComments?.mockResolvedValueOnce(0)
    await expect(service.permanentDelete(NORM_ID, actor)).resolves.toBeUndefined()
    expect(repository.hardDelete).toHaveBeenCalledWith(NORM_ID, '/normatividad/norma')
  })
})

})
