import { sql } from 'drizzle-orm'
import type { AnyPgColumn } from 'drizzle-orm/pg-core'
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { primaryId, softDeleteTimestamp, timestamps } from '../common.js'

export const menus = pgTable(
  'menus',
  {
    id: primaryId(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    location: text('location').notNull(),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    uniqueIndex('menus_slug_idx')
      .on(table.slug)
      .where(sql`${table.deletedAt} is null`),
    index('menus_location_idx').on(table.location),
    check(
      'menus_location_allowed',
      sql`${table.location} in ('header', 'footer', 'sidebar', 'other')`,
    ),
  ],
)

export const menuItems = pgTable(
  'menu_items',
  {
    id: primaryId(),
    menuId: uuid('menu_id')
      .notNull()
      .references(() => menus.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id').references((): AnyPgColumn => menuItems.id, {
      onDelete: 'restrict',
    }),
    label: text('label').notNull(),
    linkType: text('link_type').notNull(),
    url: text('url').notNull(),
    target: text('target').notNull().default('_self'),
    position: integer('position').notNull().default(0),
    visible: boolean('visible').notNull().default(true),
    ...timestamps(),
    ...softDeleteTimestamp(),
  },
  (table) => [
    index('menu_items_menu_parent_position_idx').on(table.menuId, table.parentId, table.position),
    check('menu_items_link_type_allowed', sql`${table.linkType} in ('internal', 'external')`),
    check('menu_items_target_allowed', sql`${table.target} in ('_self', '_blank')`),
    check(
      'menu_items_parent_not_self',
      sql`${table.parentId} is null or ${table.parentId} <> ${table.id}`,
    ),
  ],
)
