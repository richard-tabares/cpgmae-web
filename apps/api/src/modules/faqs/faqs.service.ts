import type {
  CreateFaqInput,
  Faq,
  FaqListQuery,
  PublicFaqListQuery,
  UpdateFaqInput,
} from '@cpgmae/contracts/content'
import type { AuditService } from '../auth/audit.js'
import type { Actor } from '../users/users.service.js'
import { richTextToPlainText, sanitizeRichText } from '../../core/content/sanitize.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createFaqsRepository } from './faqs.repository.js'

type FaqsRepository = ReturnType<typeof createFaqsRepository>
type FaqRow = NonNullable<Awaited<ReturnType<FaqsRepository['findById']>>>

export function createFaqsService({
  repository,
  audit,
}: {
  repository: FaqsRepository
  audit: AuditService
}) {
  function toFaq(row: FaqRow): Faq {
    return {
      id: row.id,
      question: row.question,
      answerHtml: sanitizeRichText(row.answerHtml),
      answerText: row.answerText,
      category: row.category,
      position: row.position,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function assertAnswer(answerHtml: string) {
    const answerText = richTextToPlainText(sanitizeRichText(answerHtml))
    if (answerText.length === 0) {
      throw new AppError('VALIDATION_ERROR', 'La respuesta de la FAQ no puede estar vacía.')
    }
    return { answerHtml: sanitizeRichText(answerHtml), answerText }
  }

  return {
    listAdmin: async (query: FaqListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        category: query.category,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toFaq), meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicFaqListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        category: query.category,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      return { items: rows.map(toFaq), meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la FAQ.')
      return toFaq(row)
    },
    create: async (input: CreateFaqInput, actor: Actor) => {
      const answer = assertAnswer(input.answerHtml)
      const position =
        input.position === undefined
          ? (await repository.maxPosition(input.category)) + 1
          : input.position
      const row = await repository.create({
        question: input.question,
        ...answer,
        category: input.category,
        position,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear la FAQ.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'faq.created',
        entityType: 'faqs',
        entityId: row.id,
        after: { question: row.question, category: row.category, position: row.position },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toFaq(row)
    },
    update: async (id: string, input: UpdateFaqInput, actor: Actor) => {
      const current = await repository.findById(id)
      if (current === undefined) throw new AppError('NOT_FOUND', 'No se encontró la FAQ.')
      if (current.deletedAt !== null) {
        throw new AppError('CONFLICT', 'La FAQ está eliminada.')
      }
      const answer = input.answerHtml === undefined ? undefined : assertAnswer(input.answerHtml)
      const row = await repository.update(id, {
        ...(input.question === undefined ? {} : { question: input.question }),
        ...(answer ?? {}),
        ...(input.category === undefined ? {} : { category: input.category }),
        ...(input.position === undefined ? {} : { position: input.position }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la FAQ.')
      await audit.record({
        actorUserId: actor.userId,
        action: 'faq.updated',
        entityType: 'faqs',
        entityId: id,
        after: { question: row.question, category: row.category, position: row.position },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
      return toFaq(row)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró la FAQ.')
      await repository.softDelete(id)
      await audit.record({
        actorUserId: actor.userId,
        action: 'faq.deleted',
        entityType: 'faqs',
        entityId: id,
        after: { deleted: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type FaqsService = ReturnType<typeof createFaqsService>
