import { and, asc, count, desc, eq, ilike, isNull, ne, or, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'
import { purgeContentArtifacts } from '../../core/content/purge.js'

export function createBudgetsRepository(db: NodePgDatabase<typeof schema>) {
  function listCondition(filters: { q?: string; year?: number; includeDeleted?: boolean }) {
    return and(
      filters.includeDeleted === true ? undefined : isNull(schema.budgets.deletedAt),
      filters.q === undefined
        ? undefined
        : or(
            ilike(schema.budgets.notes, `%${filters.q}%`),
            sql`${schema.budgets.year}::text ilike ${`%${filters.q}%`}`,
          ),
      filters.year === undefined ? undefined : eq(schema.budgets.year, filters.year),
    )
  }

  return {
    list: async (filters: {
      q?: string
      year?: number
      includeDeleted?: boolean
      offset: number
      limit: number
    }) => {
      const condition = listCondition(filters)
      const [rows, totals] = await Promise.all([
        db
          .select()
          .from(schema.budgets)
          .where(condition)
          .orderBy(desc(schema.budgets.year))
          .limit(filters.limit)
          .offset(filters.offset),
        db.select({ total: count() }).from(schema.budgets).where(condition),
      ])
      return { rows, total: totals[0]?.total ?? 0 }
    },
    findById: async (id: string) => {
      const [row] = await db.select().from(schema.budgets).where(eq(schema.budgets.id, id)).limit(1)
      return row
    },
    findByYear: async (year: number) => {
      const [row] = await db
        .select()
        .from(schema.budgets)
        .where(and(eq(schema.budgets.year, year), isNull(schema.budgets.deletedAt)))
        .limit(1)
      return row
    },
    yearExists: async (year: number, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.budgets.id })
        .from(schema.budgets)
        .where(
          and(
            eq(schema.budgets.year, year),
            exceptId === undefined ? undefined : ne(schema.budgets.id, exceptId),
          ),
        )
        .limit(1)
      return row !== undefined
    },
    isUrlReserved: async (url: string, contentId?: string) => {
      const [row] = await db
        .select({
          contentType: schema.urlRegistry.contentType,
          contentId: schema.urlRegistry.contentId,
        })
        .from(schema.urlRegistry)
        .where(eq(schema.urlRegistry.url, url))
        .limit(1)
      if (row === undefined) return false
      return row.contentType !== 'budget' || row.contentId !== contentId
    },
    create: async (values: typeof schema.budgets.$inferInsert) => {
      const [row] = await db.insert(schema.budgets).values(values).returning()
      return row
    },
    update: async (id: string, patch: Partial<typeof schema.budgets.$inferInsert>) => {
      const [row] = await db
        .update(schema.budgets)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.budgets.id, id))
        .returning()
      return row
    },
    updateTotals: async (
      id: string,
      approvedTotal: string | null,
      executedTotal: string | null,
    ) => {
      const [row] = await db
        .update(schema.budgets)
        .set({ approvedTotal, executedTotal, updatedAt: new Date() })
        .where(eq(schema.budgets.id, id))
        .returning()
      return row
    },
    softDelete: async (id: string) => {
      const [row] = await db
        .update(schema.budgets)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.budgets.id, id))
        .returning()
      return row
    },
    restore: async (id: string) => {
      const [row] = await db
        .update(schema.budgets)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(eq(schema.budgets.id, id))
        .returning()
      return row
    },
    createRedirect: async (fromPath: string, toPath: string) => {
      const [existing] = await db
        .select({ id: schema.redirects.id })
        .from(schema.redirects)
        .where(and(eq(schema.redirects.fromPath, fromPath), isNull(schema.redirects.deletedAt)))
        .limit(1)
      if (existing === undefined) {
        await db.insert(schema.redirects).values({
          fromPath,
          toPath,
          statusCode: 301,
          reason: 'slug_change',
        })
        return
      }
      await db
        .update(schema.redirects)
        .set({ toPath, statusCode: 301, updatedAt: new Date() })
        .where(eq(schema.redirects.id, existing.id))
    },
    itemsFor: async (budgetId: string) =>
      db
        .select()
        .from(schema.budgetItems)
        .where(and(eq(schema.budgetItems.budgetId, budgetId), isNull(schema.budgetItems.deletedAt)))
        .orderBy(asc(schema.budgetItems.position), asc(schema.budgetItems.createdAt)),
    findItemById: async (id: string) => {
      const [row] = await db
        .select()
        .from(schema.budgetItems)
        .where(eq(schema.budgetItems.id, id))
        .limit(1)
      return row
    },
    itemCodeExists: async (budgetId: string, code: string, exceptId?: string) => {
      const [row] = await db
        .select({ id: schema.budgetItems.id })
        .from(schema.budgetItems)
        .where(
          and(
            eq(schema.budgetItems.budgetId, budgetId),
            eq(schema.budgetItems.code, code),
            exceptId === undefined ? undefined : ne(schema.budgetItems.id, exceptId),
          ),
        )
        .limit(1)
      return row !== undefined
    },
    maxPosition: async (budgetId: string) => {
      const [row] = await db
        .select({
          value: sql<number>`coalesce(max(${schema.budgetItems.position}), -1)`,
        })
        .from(schema.budgetItems)
        .where(and(eq(schema.budgetItems.budgetId, budgetId), isNull(schema.budgetItems.deletedAt)))
      return Number(row?.value ?? -1)
    },
    createItem: async (values: typeof schema.budgetItems.$inferInsert) => {
      const [row] = await db.insert(schema.budgetItems).values(values).returning()
      return row
    },
    updateItem: async (id: string, patch: Partial<typeof schema.budgetItems.$inferInsert>) => {
      const [row] = await db
        .update(schema.budgetItems)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(schema.budgetItems.id, id))
        .returning()
      return row
    },
    softDeleteItem: async (id: string) => {
      const [row] = await db
        .update(schema.budgetItems)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.budgetItems.id, id))
        .returning()
      return row
    },
    hardDelete: async (id: string, url: string) => {
      return db.transaction(async (tx) => {
        const [row] = await tx.delete(schema.budgets).where(eq(schema.budgets.id, id)).returning()
        if (row !== undefined) {
          await purgeContentArtifacts(tx, { contentType: 'budget', contentId: id, url, })
        }
        return row
      })
    },
  }
}
