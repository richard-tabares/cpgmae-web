import { z } from 'zod'
import { uuidSchema } from '../common/primitives.js'

export const contentDocumentInputSchema = z
  .object({
    mediaId: uuidSchema,
    title: z.string().trim().min(1, 'El título es obligatorio.').max(200, 'Máximo 200 caracteres.'),
  })
  .strict()

export const contentDocumentsInputSchema = z
  .array(contentDocumentInputSchema)
  .max(20, 'Se permiten máximo 20 documentos adjuntos.')
  .refine(
    (documents) => new Set(documents.map((document) => document.mediaId)).size === documents.length,
    'No se puede asociar dos veces el mismo documento.',
  )

export const contentDocumentSchema = z.object({
  mediaId: uuidSchema,
  title: z.string().min(1),
  originalName: z.string().min(1),
  mimeType: z.string().min(1),
  extension: z.string().min(1),
  sizeBytes: z.number().int().positive(),
})

export type ContentDocumentInput = z.infer<typeof contentDocumentInputSchema>
export type ContentDocument = z.infer<typeof contentDocumentSchema>
