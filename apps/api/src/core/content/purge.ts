import { and, eq, inArray, isNull } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from '../../db/schema/index.js'

type Database = NodePgDatabase<typeof schema>
type PurgeTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]

export async function purgeContentArtifacts(
  tx: PurgeTransaction,
  input: { contentType: string; contentId: string; url?: string },
): Promise<void> {
  if (input.url !== undefined) {
    const redirects = await tx
      .select({ id: schema.redirects.id })
      .from(schema.redirects)
      .where(and(eq(schema.redirects.toPath, input.url), isNull(schema.redirects.deletedAt)))

    if (redirects.length > 0) {
      const now = new Date()
      const ids = redirects.map((redirect) => redirect.id)
      await tx
        .update(schema.redirects)
        .set({ deletedAt: now, updatedAt: now })
        .where(inArray(schema.redirects.id, ids))
      await tx
        .delete(schema.urlRegistry)
        .where(
          and(
            eq(schema.urlRegistry.contentType, 'redirect'),
            inArray(schema.urlRegistry.contentId, ids),
          ),
        )
    }
  }

  await tx
    .delete(schema.transparencyItems)
    .where(
      and(
        eq(schema.transparencyItems.contentType, input.contentType),
        eq(schema.transparencyItems.contentId, input.contentId),
      ),
    )

  await tx
    .delete(schema.urlRegistry)
    .where(
      and(
        eq(schema.urlRegistry.contentType, input.contentType),
        eq(schema.urlRegistry.contentId, input.contentId),
      ),
    )
}
