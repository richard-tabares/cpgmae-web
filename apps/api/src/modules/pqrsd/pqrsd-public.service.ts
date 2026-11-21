import { unlink } from 'node:fs/promises'
import type { Logger } from 'pino'
import type {
  PqrsdLookupQuery,
  PqrsdPublicAttachment,
  PqrsdPublicHistory,
  PqrsdPublicMessage,
  PqrsdPublicRequest,
  PqrsdReceipt,
  PqrsdStatus,
  PqrsdSubmission,
  PqrsdType,
} from '@cpgmae/contracts/pqrsd'
import { AppError } from '../../http/errors/app-error.js'
import { sha256 } from '../../core/files/checksum.js'
import { validateUploadedFile } from '../../core/files/file-validation.js'
import { resolveMediaFile, storeMediaFile } from '../../core/files/media-storage.js'
import { calculateDueAt, effectiveDueAt, effectivePqrsdStatus } from '../../core/pqrsd/deadlines.js'
import {
  generateConsultCode,
  normalizeRadicado,
  radicadoYear,
  safeConsultCodeEquals,
} from '../../core/pqrsd/radicado.js'
import type { createPqrsdRepository } from './pqrsd.repository.js'

type PqrsdRepository = Pick<
  ReturnType<typeof createPqrsdRepository>,
  | 'createSubmission'
  | 'findByRadicado'
  | 'publicMessages'
  | 'publicHistory'
  | 'publicAttachments'
  | 'findPublicAttachment'
>

type UploadedAttachment = {
  buffer: Buffer
  originalName: string
  mimeType: string
}

type AckQueue = {
  enqueueEmail: (payload: {
    to: string
    template: 'pqrsd.received'
    dedupeKey: string
    data: {
      requesterName?: string
      radicado: string
      consultCode: string
      dueAt: string
      consultUrl: string
    }
  }) => Promise<void>
}

const ALLOWED_ATTACHMENT_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png'])
const MAX_ATTACHMENTS = 3
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
const MAX_TOTAL_ATTACHMENT_BYTES = 30 * 1024 * 1024

export function createPqrsdService({
  repository,
  jobQueue,
  logger,
  uploadDir,
  siteUrl,
}: {
  repository: PqrsdRepository
  jobQueue: AckQueue
  logger: Logger
  uploadDir: string
  siteUrl: string
}) {
  async function authorize(radicadoInput: string, code: string | undefined) {
    const radicado = normalizeRadicado(radicadoInput)
    const row = await repository.findByRadicado(radicado)
    const validCode = safeConsultCodeEquals(row?.consultCode ?? 'INVALID', code)
    if (row === undefined || !validCode) {
      throw new AppError('NOT_FOUND', 'No se encontró la PQRSD.')
    }
    return row
  }

  function messageDirection(direction: string): 'inbound' | 'outbound' {
    return direction === 'inbound' ? 'inbound' : 'outbound'
  }

  function toPublicMessage(row: {
    id: string
    direction: string
    body: string
    createdAt: Date
  }): PqrsdPublicMessage {
    return {
      id: row.id,
      direction: messageDirection(row.direction),
      body: row.body,
      createdAt: row.createdAt.toISOString(),
    }
  }

  function toPublicHistory(row: {
    fromStatus: string | null
    toStatus: string
    changedAt: Date
  }): PqrsdPublicHistory {
    return {
      fromStatus: row.fromStatus as PqrsdStatus | null,
      toStatus: row.toStatus as PqrsdStatus,
      changedAt: row.changedAt.toISOString(),
    }
  }

  function toPublicAttachment(row: {
    id: string
    originalName: string
    mimeType: string
    sizeBytes: number
    createdAt: Date
  }): PqrsdPublicAttachment {
    return {
      id: row.id,
      originalName: row.originalName,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      createdAt: row.createdAt.toISOString(),
    }
  }

  return {
    submit: async (input: PqrsdSubmission, files: UploadedAttachment[]): Promise<PqrsdReceipt> => {
      if (files.length > MAX_ATTACHMENTS) {
        throw new AppError('VALIDATION_ERROR', 'Solo se permiten tres adjuntos.')
      }

      const totalBytes = files.reduce((total, file) => total + file.buffer.byteLength, 0)
      if (totalBytes > MAX_TOTAL_ATTACHMENT_BYTES) {
        throw new AppError('PAYLOAD_TOO_LARGE', 'Los adjuntos superan el tamaño permitido.')
      }

      const receivedAt = new Date()
      const dueAt = calculateDueAt(input.type, receivedAt)
      const consultCode = generateConsultCode()
      const storedPaths: string[] = []
      const attachments: {
        storageKey: string
        originalName: string
        mimeType: string
        extension: string
        sizeBytes: number
        checksumSha256: string
        kind: 'image' | 'document'
      }[] = []

      try {
        for (const file of files) {
          if (file.buffer.byteLength > MAX_ATTACHMENT_BYTES) {
            throw new AppError('PAYLOAD_TOO_LARGE', 'Un adjunto supera el tamaño permitido.')
          }

          const validated = await validateUploadedFile({
            buffer: file.buffer,
            originalName: file.originalName,
            declaredMimeType: file.mimeType,
          })

          if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(validated.mimeType)) {
            throw new AppError('VALIDATION_ERROR', 'Solo se permiten adjuntos PDF, JPG o PNG.')
          }

          const stored = await storeMediaFile({
            uploadDir,
            buffer: file.buffer,
            kind: validated.kind,
            extension: validated.extension,
            folder: 'pqrsd',
          })
          storedPaths.push(stored.absolutePath)

          attachments.push({
            storageKey: stored.storageKey,
            originalName: file.originalName,
            mimeType: validated.mimeType,
            extension: validated.extension,
            sizeBytes: file.buffer.byteLength,
            checksumSha256: sha256(file.buffer),
            kind: validated.kind,
          })
        }

        const created = await repository.createSubmission({
          consultCode,
          sequenceYear: radicadoYear(receivedAt),
          type: input.type,
          isAnonymous: input.isAnonymous,
          requesterName: input.isAnonymous ? null : (input.requesterName ?? null),
          requesterDocumentType: input.isAnonymous ? null : (input.requesterDocumentType ?? null),
          requesterDocumentNumber: input.isAnonymous
            ? null
            : (input.requesterDocumentNumber ?? null),
          requesterEmail: input.isAnonymous ? null : (input.requesterEmail ?? null),
          requesterPhone: input.isAnonymous ? null : (input.requesterPhone ?? null),
          requesterAddress: input.isAnonymous ? null : (input.requesterAddress ?? null),
          responseChannel: input.isAnonymous ? null : 'email',
          subject: input.subject,
          body: input.body,
          receivedAt,
          dueAt,
          attachments,
        })

        if (!input.isAnonymous && input.requesterEmail !== undefined) {
          try {
            await jobQueue.enqueueEmail({
              to: input.requesterEmail,
              template: 'pqrsd.received',
              dedupeKey: `pqrsd.received:${created.radicado}`,
              data: {
                ...(input.requesterName === undefined
                  ? {}
                  : { requesterName: input.requesterName }),
                radicado: created.radicado,
                consultCode: created.consultCode,
                dueAt: created.dueAt.toISOString(),
                consultUrl: `${siteUrl}/pqrsd/${encodeURIComponent(created.radicado)}`,
              },
            })
          } catch (error) {
            logger.warn({ err: error, radicado: created.radicado }, 'pqrsd_ack_enqueue_failed')
          }
        }

        return {
          radicado: created.radicado,
          consultCode: created.consultCode,
          dueAt: created.dueAt.toISOString(),
          status: 'radicada',
        }
      } catch (error) {
        await Promise.allSettled(storedPaths.map((path) => unlink(path)))
        throw error
      }
    },
    getPublic: async (
      radicadoInput: string,
      query: PqrsdLookupQuery,
    ): Promise<PqrsdPublicRequest> => {
      const row = await authorize(radicadoInput, query.code)
      const [messagesRows, historyRows, attachmentRows] = await Promise.all([
        repository.publicMessages(row.id),
        repository.publicHistory(row.id),
        repository.publicAttachments(row.id),
      ])
      const messages = messagesRows.map(toPublicMessage)
      const response = [...messages].reverse().find((message) => message.direction === 'outbound')
      const dueAt = effectiveDueAt(row)

      return {
        radicado: row.radicado,
        type: row.type as PqrsdType,
        subject: row.subject,
        status: effectivePqrsdStatus(row.status as PqrsdStatus, dueAt),
        receivedAt: row.receivedAt.toISOString(),
        dueAt: dueAt.toISOString(),
        respondedAt: row.respondedAt?.toISOString() ?? null,
        closedAt: row.closedAt?.toISOString() ?? null,
        response: response ?? null,
        messages,
        history: historyRows.map(toPublicHistory),
        attachments: attachmentRows.map(toPublicAttachment),
      }
    },
    downloadAttachment: async (
      radicadoInput: string,
      attachmentId: string,
      query: PqrsdLookupQuery,
    ) => {
      const row = await authorize(radicadoInput, query.code)
      const attachment = await repository.findPublicAttachment(row.id, attachmentId)
      if (attachment === undefined) {
        throw new AppError('NOT_FOUND', 'No se encontró el adjunto.')
      }

      return {
        path: resolveMediaFile(uploadDir, attachment.storageKey),
        mimeType: attachment.mimeType,
        downloadName: attachment.originalName,
      }
    },
  }
}

export type PqrsdService = ReturnType<typeof createPqrsdService>
