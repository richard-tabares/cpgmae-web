import { z } from 'zod'
import { createEnvelopeSchema } from '../common/envelope.js'
import { paginationMetaSchema, paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'

export const SEARCH_CONTENT_TYPES = [
  'page',
  'news',
  'document',
  'event',
  'norm',
  'norm_comment',
  'contract',
  'project',
  'plan',
  'report',
  'dataset',
  'faq',
  'gallery',
  'budget',
] as const

export const SEARCH_SECTION_NAMES = {
  noticias: 'Noticias',
  institucional: 'Institucional',
  transparencia: 'Transparencia',
  atencion: 'Atención a la ciudadanía',
  participa: 'Participación',
  planes: 'Planes',
  planeacion: 'Planeación, presupuesto e informes',
  'datos-abiertos': 'Datos abiertos',
  politicas: 'Políticas',
  otra: 'Otra',
  normatividad: 'Normatividad',
  contratacion: 'Contratación',
} as const

export const searchContentTypeSchema = z.enum(SEARCH_CONTENT_TYPES)

const typeFilterSchema = z.preprocess((value) => {
  if (value === undefined || value === null) return undefined
  const values = Array.isArray(value) ? value : [value]
  return values
    .flatMap((item) => String(item).split(','))
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}, z.array(searchContentTypeSchema).min(1).optional())

const queryTextSchema = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim() || undefined : value),
  z.string().max(200).optional(),
)

const yearSchema = z.coerce.number().int().min(1900).max(2100).optional()
const dateFilterSchema = z.iso.date().optional()

export const searchQuerySchema = paginationQuerySchema
  .extend({
    q: queryTextSchema,
    type: typeFilterSchema,
    section: z.string().trim().min(1).max(80).optional(),
    category: z.string().trim().min(1).max(120).optional(),
    year: yearSchema,
    from: dateFilterSchema,
    to: dateFilterSchema,
  })
  .strict()
  .superRefine((query, context) => {
    const hasFilter =
      query.type !== undefined ||
      query.section !== undefined ||
      query.category !== undefined ||
      query.year !== undefined ||
      query.from !== undefined ||
      query.to !== undefined

    if (query.q === undefined && !hasFilter) {
      context.addIssue({
        code: 'custom',
        message: 'Ingresa al menos dos caracteres o aplica un filtro.',
        path: ['q'],
      })
    }

    if (query.q !== undefined && query.q.length === 1 && !hasFilter) {
      context.addIssue({
        code: 'custom',
        message: 'El texto debe tener al menos dos caracteres.',
        path: ['q'],
      })
    }

    if (query.from !== undefined && query.to !== undefined && query.from > query.to) {
      context.addIssue({
        code: 'custom',
        message: 'La fecha inicial no puede ser posterior a la final.',
        path: ['to'],
      })
    }
  })

export const searchSectionSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
})

export const searchResultSchema = z.object({
  id: uuidSchema,
  contentId: uuidSchema,
  type: searchContentTypeSchema,
  title: z.string(),
  summary: z.string().nullable(),
  url: z.string().min(1),
  publishedAt: isoDateTimeSchema.nullable(),
  category: z.string().nullable(),
  section: searchSectionSchema.nullable(),
  highlight: z.string(),
})

export const searchTypeFacetSchema = z.object({
  value: searchContentTypeSchema,
  count: z.number().int().min(0),
})

export const searchValueFacetSchema = z.object({
  value: z.string().min(1),
  count: z.number().int().min(0),
})

export const searchSectionFacetSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  count: z.number().int().min(0),
})

export const searchFacetsSchema = z.object({
  type: z.array(searchTypeFacetSchema),
  section: z.array(searchSectionFacetSchema),
  category: z.array(searchValueFacetSchema),
  year: z.array(searchValueFacetSchema),
})

export const searchDataSchema = z.object({
  items: z.array(searchResultSchema),
  facets: searchFacetsSchema,
})

export const searchResponseSchema = createEnvelopeSchema(searchDataSchema, paginationMetaSchema)

export type SearchContentType = z.infer<typeof searchContentTypeSchema>
export type SearchQuery = z.infer<typeof searchQuerySchema>
export type SearchSection = z.infer<typeof searchSectionSchema>
export type SearchResult = z.infer<typeof searchResultSchema>
export type SearchFacets = z.infer<typeof searchFacetsSchema>
export type SearchData = z.infer<typeof searchDataSchema>
export type SearchResponse = z.infer<typeof searchResponseSchema>
