import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { contentDocumentSchema, contentDocumentsInputSchema } from './attachments.js'
import { booleanQuerySchema, contentStatusSchema, slugSchema } from './shared.js'

export const newsCategorySchema = z.object({
  id: uuidSchema,
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().nullable(),
  newsCount: z.number().int().min(0),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const newsTagSchema = z.object({
  id: uuidSchema,
  name: z.string().min(1),
  slug: z.string().min(1),
  newsCount: z.number().int().min(0),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const newsImageSchema = z.object({
  id: uuidSchema,
  newsId: uuidSchema,
  mediaId: uuidSchema,
  originalName: z.string().min(1),
  altText: z.string(),
  caption: z.string().nullable(),
  position: z.number().int().min(0),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

export const newsImagesInputSchema = z
  .array(
    z
      .object({
        mediaId: uuidSchema,
      })
      .strict(),
  )
  .max(50, 'Se permiten máximo 50 imágenes por noticia.')
  .refine(
    (images) => new Set(images.map((image) => image.mediaId)).size === images.length,
    'No se puede asociar dos veces la misma imagen.',
  )

export const newsSchema = z.object({
  id: uuidSchema,
  title: z.string().min(1),
  slug: z.string().min(1),
  excerpt: z.string().nullable(),
  bodyHtml: z.string(),
  bodyText: z.string(),
  coverMediaId: uuidSchema.nullable(),
  author: z.string().nullable(),
  source: z.string().nullable(),
  isFeatured: z.boolean(),
  publishedAt: isoDateTimeSchema,
  status: contentStatusSchema,
  url: z.string().min(1),
  categories: z.array(newsCategorySchema),
  tags: z.array(newsTagSchema),
  images: z.array(newsImageSchema),
  documents: z.array(contentDocumentSchema),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const newsListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().min(1).max(120).optional(),
    tag: z.string().trim().min(1).max(120).optional(),
    featured: booleanQuerySchema,
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const publicNewsListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().min(1).max(120).optional(),
    tag: z.string().trim().min(1).max(120).optional(),
    featured: booleanQuerySchema,
  })
  .strict()

export const createNewsSchema = z
  .object({
    title: z.string().trim().min(1).max(300),
    slug: slugSchema,
    excerpt: z.string().trim().max(500).optional(),
    bodyHtml: z.string().trim().min(1).max(100_000),
    coverMediaId: uuidSchema.optional(),
    author: z.string().trim().max(200).optional(),
    source: z.string().trim().max(200).optional(),
    isFeatured: z.boolean().optional(),
    publishedAt: isoDateTimeSchema.optional(),
    categoryIds: z.array(uuidSchema).min(1),
    tagIds: z.array(uuidSchema).optional(),
    images: newsImagesInputSchema.optional(),
    documents: contentDocumentsInputSchema.optional(),
  })
  .strict()

export const updateNewsSchema = z
  .object({
    title: z.string().trim().min(1).max(300).optional(),
    slug: slugSchema.optional(),
    excerpt: z.string().trim().max(500).nullable().optional(),
    bodyHtml: z.string().trim().min(1).max(100_000).optional(),
    coverMediaId: uuidSchema.nullable().optional(),
    author: z.string().trim().max(200).nullable().optional(),
    source: z.string().trim().max(200).nullable().optional(),
    isFeatured: z.boolean().optional(),
    publishedAt: isoDateTimeSchema.optional(),
    categoryIds: z.array(uuidSchema).min(1).optional(),
    tagIds: z.array(uuidSchema).optional(),
    images: newsImagesInputSchema.optional(),
    documents: contentDocumentsInputSchema.optional(),
  })
  .strict()

export const createNewsCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional(),
  })
  .strict()

export const updateNewsCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .strict()

export const createNewsTagSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
  })
  .strict()

export const updateNewsTagSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
  })
  .strict()

export const newsCategoryListQuerySchema = paginationQuerySchema
  .extend({ includeDeleted: booleanQuerySchema })
  .strict()
export const newsTagListQuerySchema = paginationQuerySchema
  .extend({ includeDeleted: booleanQuerySchema })
  .strict()

export const newsResponseSchema = createItemEnvelopeSchema(newsSchema)
export const newsListResponseSchema = createListEnvelopeSchema(newsSchema)
export const newsCategoryResponseSchema = createItemEnvelopeSchema(newsCategorySchema)
export const newsCategoryListResponseSchema = createListEnvelopeSchema(newsCategorySchema)
export const newsTagResponseSchema = createItemEnvelopeSchema(newsTagSchema)
export const newsTagListResponseSchema = createListEnvelopeSchema(newsTagSchema)

export type News = z.infer<typeof newsSchema>
export type NewsImage = z.infer<typeof newsImageSchema>
export type NewsImageInput = z.infer<typeof newsImagesInputSchema>[number]
export type NewsCategory = z.infer<typeof newsCategorySchema>
export type NewsTag = z.infer<typeof newsTagSchema>
export type NewsListQuery = z.infer<typeof newsListQuerySchema>
export type PublicNewsListQuery = z.infer<typeof publicNewsListQuerySchema>
export type CreateNewsInput = z.infer<typeof createNewsSchema>
export type UpdateNewsInput = z.infer<typeof updateNewsSchema>
export type CreateNewsCategoryInput = z.infer<typeof createNewsCategorySchema>
export type UpdateNewsCategoryInput = z.infer<typeof updateNewsCategorySchema>
export type CreateNewsTagInput = z.infer<typeof createNewsTagSchema>
export type UpdateNewsTagInput = z.infer<typeof updateNewsTagSchema>
export type NewsCategoryListQuery = z.infer<typeof newsCategoryListQuerySchema>
export type NewsTagListQuery = z.infer<typeof newsTagListQuerySchema>
