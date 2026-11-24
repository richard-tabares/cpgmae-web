import { z } from 'zod'
import { createItemEnvelopeSchema, createListEnvelopeSchema } from '../common/envelope.js'
import { paginationQuerySchema } from '../common/pagination.js'
import { isoDateTimeSchema, uuidSchema } from '../common/primitives.js'
import { booleanQuerySchema, slugSchema } from './shared.js'

export const MENU_LOCATIONS = ['header', 'footer', 'sidebar', 'other'] as const
export const MENU_LINK_TYPES = ['internal', 'external'] as const
export const MENU_TARGETS = ['_self', '_blank'] as const

export const menuLocationSchema = z.enum(MENU_LOCATIONS)
export const menuLinkTypeSchema = z.enum(MENU_LINK_TYPES)
export const menuTargetSchema = z.enum(MENU_TARGETS)

export const menuItemSchema = z.object({
  id: uuidSchema,
  menuId: uuidSchema,
  parentId: uuidSchema.nullable(),
  label: z.string().min(1),
  linkType: menuLinkTypeSchema,
  url: z.string().min(1),
  target: menuTargetSchema,
  position: z.number().int().min(0),
  visible: z.boolean(),
  warnings: z.array(z.string()),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export const menuSchema = z.object({
  id: uuidSchema,
  name: z.string().min(1),
  slug: z.string().min(1),
  location: menuLocationSchema,
  items: z.array(menuItemSchema),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
})

export type MenuTreeNode = z.infer<typeof menuItemSchema> & { children: MenuTreeNode[] }

export const menuTreeNodeSchema: z.ZodType<MenuTreeNode> = menuItemSchema.extend({
  children: z.lazy(() => z.array(menuTreeNodeSchema)),
})

export const publicMenuSchema = menuSchema.extend({
  tree: z.array(menuTreeNodeSchema),
})

export const menuListQuerySchema = paginationQuerySchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    location: menuLocationSchema.optional(),
    includeDeleted: booleanQuerySchema,
  })
  .strict()

export const createMenuSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    slug: slugSchema,
    location: menuLocationSchema,
  })
  .strict()

export const updateMenuSchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    slug: slugSchema.optional(),
    location: menuLocationSchema.optional(),
  })
  .strict()

export const createMenuItemSchema = z
  .object({
    parentId: uuidSchema.nullable().optional(),
    label: z.string().trim().min(1).max(200),
    linkType: menuLinkTypeSchema,
    url: z.string().trim().min(1).max(2000),
    target: menuTargetSchema.default('_self'),
    position: z.number().int().min(0).default(0),
    visible: z.boolean().default(true),
  })
  .strict()

export const updateMenuItemSchema = z
  .object({
    parentId: uuidSchema.nullable().optional(),
    label: z.string().trim().min(1).max(200).optional(),
    linkType: menuLinkTypeSchema.optional(),
    url: z.string().trim().min(1).max(2000).optional(),
    target: menuTargetSchema.optional(),
    position: z.number().int().min(0).optional(),
    visible: z.boolean().optional(),
  })
  .strict()

export const reorderMenuItemsSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            id: uuidSchema,
            parentId: uuidSchema.nullable().optional(),
            position: z.number().int().min(0),
          })
          .strict(),
      )
      .min(1),
  })
  .strict()

export const menuItemResponseSchema = createItemEnvelopeSchema(menuItemSchema)
export const menuResponseSchema = createItemEnvelopeSchema(menuSchema)
export const menuListResponseSchema = createListEnvelopeSchema(menuSchema)
export const publicMenuResponseSchema = createItemEnvelopeSchema(publicMenuSchema)

export type MenuLocation = z.infer<typeof menuLocationSchema>
export type MenuItem = z.infer<typeof menuItemSchema>
export type Menu = z.infer<typeof menuSchema>
export type PublicMenu = z.infer<typeof publicMenuSchema>
export type MenuListQuery = z.infer<typeof menuListQuerySchema>
export type CreateMenuInput = z.infer<typeof createMenuSchema>
export type UpdateMenuInput = z.infer<typeof updateMenuSchema>
export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>
export type ReorderMenuItemsInput = z.infer<typeof reorderMenuItemsSchema>
