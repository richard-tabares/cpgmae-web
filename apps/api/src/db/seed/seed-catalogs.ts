import { sql } from 'drizzle-orm'
import type { Database } from '../client.js'
import * as schema from '../schema/index.js'
import { INITIAL_SETTINGS, TRANSPARENCY_SECTIONS } from './catalogs/index.js'

const { settings, transparencySections } = schema

export type CatalogSeedResult = {
  transparencySections: number
  settings: number
}

export async function seedCatalogsWithDrizzle(database: Database): Promise<CatalogSeedResult> {
  return database.db.transaction(async (transaction) => {
    for (const section of TRANSPARENCY_SECTIONS) {
      await transaction
        .insert(transparencySections)
        .values({
          code: section.code,
          name: section.name,
          description: section.description,
          position: section.position,
          isMandatory: true,
          legalBasis: section.legalBasis,
          notApplicable: section.notApplicable,
          justification: section.justification,
        })
        .onConflictDoUpdate({
          target: transparencySections.code,
          set: {
            name: section.name,
            description: section.description,
            position: section.position,
            isMandatory: true,
            legalBasis: section.legalBasis,
            notApplicable: section.notApplicable,
            justification: section.justification,
            updatedAt: new Date(),
          },
        })
    }

    for (const setting of INITIAL_SETTINGS) {
      await transaction
        .insert(settings)
        .values({
          key: setting.key,
          value: setting.value,
          scope: setting.scope,
          description: setting.description,
        })
        .onConflictDoUpdate({
          target: settings.key,
          targetWhere: sql`${settings.deletedAt} is null`,
          set: {
            value: setting.value,
            scope: setting.scope,
            description: setting.description,
            updatedAt: new Date(),
          },
        })
    }

    return {
      transparencySections: TRANSPARENCY_SECTIONS.length,
      settings: INITIAL_SETTINGS.length,
    }
  })
}
