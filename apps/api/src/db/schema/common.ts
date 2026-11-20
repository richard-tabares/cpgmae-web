import { sql } from 'drizzle-orm'
import { timestamp, uuid } from 'drizzle-orm/pg-core'

export function primaryId() {
  return uuid('id')
    .primaryKey()
    .default(sql`uuidv7()`)
}

export function timestamps() {
  return {
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  }
}

export function softDeleteTimestamp() {
  return {
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  }
}
