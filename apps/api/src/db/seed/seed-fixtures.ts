import { reconcilePqrsdSequence } from '../../modules/pqrsd/pqrsd-sequence.js'
import type { Database } from '../client.js'
import * as schema from '../schema/index.js'
import {
  BUDGET_FIXTURES,
  BUDGET_ITEM_FIXTURES,
  CONTRACT_DOCUMENT_FIXTURES,
  CONTRACT_FIXTURES,
  DATASET_FIXTURES,
  DATASET_RESOURCE_FIXTURES,
  EVENT_FIXTURES,
  FAQ_FIXTURES,
  GALLERY_FIXTURES,
  GALLERY_ITEM_FIXTURES,
  MEDIA_FIXTURES,
  MENU_FIXTURES,
  MENU_ITEM_FIXTURES,
  NEWS_CATEGORY_FIXTURES,
  NEWS_CATEGORY_LINK_FIXTURES,
  NEWS_FIXTURES,
  NEWS_TAG_FIXTURES,
  NEWS_TAG_LINK_FIXTURES,
  NORM_COMMENT_FIXTURES,
  NORM_FIXTURES,
  PAGE_FIXTURES,
  PLAN_FIXTURES,
  PQRSD_ASSIGNMENT_FIXTURES,
  PQRSD_ATTACHMENT_FIXTURES,
  PQRSD_MESSAGE_FIXTURES,
  PQRSD_REPORT_FIXTURES,
  PQRSD_REQUEST_FIXTURES,
  PQRSD_STATUS_HISTORY_FIXTURES,
  PROJECT_FIXTURES,
  REDIRECT_FIXTURES,
  REPORT_FIXTURES,
  TRANSPARENCY_ITEM_FIXTURES,
  TRANSPARENCY_SUBSECTION_FIXTURES,
  USER_FIXTURE,
} from './fixtures/index.js'

export type FixtureSeedResult = {
  rows: number
}

export async function seedFixturesWithDrizzle(database: Database): Promise<FixtureSeedResult> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Los fixtures de desarrollo no se siembran en producción.')
  }

  return database.db.transaction(async (transaction) => {
    let rows = 0

    await transaction
      .insert(schema.users)
      .values(USER_FIXTURE)
      .onConflictDoUpdate({
        target: schema.users.id,
        set: {
          name: USER_FIXTURE.name,
          email: USER_FIXTURE.email,
          emailVerified: USER_FIXTURE.emailVerified,
          updatedAt: new Date(),
        },
      })
    rows += 1

    for (const row of MEDIA_FIXTURES) {
      await transaction
        .insert(schema.media)
        .values(row)
        .onConflictDoUpdate({ target: schema.media.id, set: { ...row, updatedAt: new Date() } })
      rows += 1
    }

    for (const row of PAGE_FIXTURES) {
      await transaction
        .insert(schema.pages)
        .values(row)
        .onConflictDoUpdate({ target: schema.pages.id, set: { ...row, updatedAt: new Date() } })
      rows += 1
    }

    for (const row of NEWS_FIXTURES) {
      await transaction
        .insert(schema.news)
        .values(row)
        .onConflictDoUpdate({ target: schema.news.id, set: { ...row, updatedAt: new Date() } })
      rows += 1
    }

    for (const row of NEWS_CATEGORY_FIXTURES) {
      await transaction
        .insert(schema.newsCategories)
        .values(row)
        .onConflictDoUpdate({
          target: schema.newsCategories.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of NEWS_TAG_FIXTURES) {
      await transaction
        .insert(schema.newsTags)
        .values(row)
        .onConflictDoUpdate({ target: schema.newsTags.id, set: { ...row, updatedAt: new Date() } })
      rows += 1
    }

    for (const row of NEWS_CATEGORY_LINK_FIXTURES) {
      await transaction.insert(schema.newsCategoryLinks).values(row).onConflictDoNothing()
      rows += 1
    }

    for (const row of NEWS_TAG_LINK_FIXTURES) {
      await transaction.insert(schema.newsTagLinks).values(row).onConflictDoNothing()
      rows += 1
    }

    for (const row of GALLERY_FIXTURES) {
      await transaction
        .insert(schema.galleries)
        .values(row)
        .onConflictDoUpdate({
          target: schema.galleries.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of GALLERY_ITEM_FIXTURES) {
      await transaction
        .insert(schema.galleryItems)
        .values(row)
        .onConflictDoUpdate({
          target: schema.galleryItems.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of MENU_FIXTURES) {
      await transaction
        .insert(schema.menus)
        .values(row)
        .onConflictDoUpdate({ target: schema.menus.id, set: { ...row, updatedAt: new Date() } })
      rows += 1
    }

    for (const row of MENU_ITEM_FIXTURES) {
      await transaction
        .insert(schema.menuItems)
        .values(row)
        .onConflictDoUpdate({
          target: schema.menuItems.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of REDIRECT_FIXTURES) {
      await transaction
        .insert(schema.redirects)
        .values(row)
        .onConflictDoUpdate({
          target: schema.redirects.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of EVENT_FIXTURES) {
      await transaction
        .insert(schema.events)
        .values(row)
        .onConflictDoUpdate({ target: schema.events.id, set: { ...row, updatedAt: new Date() } })
      rows += 1
    }

    for (const row of FAQ_FIXTURES) {
      await transaction
        .insert(schema.faqs)
        .values(row)
        .onConflictDoUpdate({ target: schema.faqs.id, set: { ...row, updatedAt: new Date() } })
      rows += 1
    }

    for (const row of NORM_FIXTURES) {
      await transaction
        .insert(schema.norms)
        .values(row)
        .onConflictDoUpdate({ target: schema.norms.id, set: { ...row, updatedAt: new Date() } })
      rows += 1
    }

    for (const row of NORM_COMMENT_FIXTURES) {
      await transaction
        .insert(schema.normComments)
        .values(row)
        .onConflictDoUpdate({
          target: schema.normComments.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of CONTRACT_FIXTURES) {
      await transaction
        .insert(schema.contracts)
        .values(row)
        .onConflictDoUpdate({
          target: schema.contracts.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of CONTRACT_DOCUMENT_FIXTURES) {
      await transaction
        .insert(schema.contractDocuments)
        .values(row)
        .onConflictDoUpdate({
          target: schema.contractDocuments.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of PROJECT_FIXTURES) {
      await transaction
        .insert(schema.projects)
        .values(row)
        .onConflictDoUpdate({
          target: schema.projects.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of PLAN_FIXTURES) {
      await transaction
        .insert(schema.plans)
        .values(row)
        .onConflictDoUpdate({ target: schema.plans.id, set: { ...row, updatedAt: new Date() } })
      rows += 1
    }

    for (const row of REPORT_FIXTURES) {
      await transaction
        .insert(schema.reports)
        .values(row)
        .onConflictDoUpdate({ target: schema.reports.id, set: { ...row, updatedAt: new Date() } })
      rows += 1
    }

    for (const row of BUDGET_FIXTURES) {
      await transaction
        .insert(schema.budgets)
        .values(row)
        .onConflictDoUpdate({ target: schema.budgets.id, set: { ...row, updatedAt: new Date() } })
      rows += 1
    }

    for (const row of BUDGET_ITEM_FIXTURES) {
      await transaction
        .insert(schema.budgetItems)
        .values(row)
        .onConflictDoUpdate({
          target: schema.budgetItems.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of DATASET_FIXTURES) {
      await transaction
        .insert(schema.datasets)
        .values(row)
        .onConflictDoUpdate({ target: schema.datasets.id, set: { ...row, updatedAt: new Date() } })
      rows += 1
    }

    for (const row of DATASET_RESOURCE_FIXTURES) {
      await transaction
        .insert(schema.datasetResources)
        .values(row)
        .onConflictDoUpdate({
          target: schema.datasetResources.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    const sectionRows = await transaction
      .select({ id: schema.transparencySections.id, code: schema.transparencySections.code })
      .from(schema.transparencySections)
    const sectionByCode = new Map(sectionRows.map((section) => [section.code, section.id]))

    for (const row of TRANSPARENCY_SUBSECTION_FIXTURES) {
      const sectionId = sectionByCode.get(row.sectionCode)
      if (sectionId === undefined) {
        throw new Error(
          `Falta la sección de Transparencia ${row.sectionCode}. Ejecuta primero el seed de catálogos.`,
        )
      }
      await transaction
        .insert(schema.transparencySubsections)
        .values({
          id: row.id,
          sectionId,
          name: row.name,
          description: row.description,
          position: row.position,
        })
        .onConflictDoUpdate({
          target: schema.transparencySubsections.id,
          set: {
            sectionId,
            name: row.name,
            description: row.description,
            position: row.position,
            updatedAt: new Date(),
          },
        })
      rows += 1
    }

    for (const row of TRANSPARENCY_ITEM_FIXTURES) {
      await transaction
        .insert(schema.transparencyItems)
        .values({
          id: row.id,
          subsectionId: row.subsectionId,
          contentType: row.contentType,
          contentId: row.contentId,
          linkTitle: row.linkTitle ?? null,
          linkUrl: row.linkUrl ?? null,
          linkSummary: row.linkSummary ?? null,
          position: row.position,
        })
        .onConflictDoUpdate({
          target: schema.transparencyItems.id,
          set: {
            subsectionId: row.subsectionId,
            contentType: row.contentType,
            contentId: row.contentId,
            linkTitle: row.linkTitle ?? null,
            linkUrl: row.linkUrl ?? null,
            linkSummary: row.linkSummary ?? null,
            position: row.position,
            updatedAt: new Date(),
          },
        })
      rows += 1
    }

    for (const row of PQRSD_REQUEST_FIXTURES) {
      await transaction
        .insert(schema.pqrsdRequests)
        .values(row)
        .onConflictDoUpdate({
          target: schema.pqrsdRequests.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of PQRSD_MESSAGE_FIXTURES) {
      await transaction
        .insert(schema.pqrsdMessages)
        .values(row)
        .onConflictDoUpdate({
          target: schema.pqrsdMessages.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of PQRSD_ATTACHMENT_FIXTURES) {
      await transaction
        .insert(schema.pqrsdAttachments)
        .values(row)
        .onConflictDoUpdate({
          target: schema.pqrsdAttachments.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of PQRSD_STATUS_HISTORY_FIXTURES) {
      await transaction
        .insert(schema.pqrsdStatusHistory)
        .values(row)
        .onConflictDoUpdate({
          target: schema.pqrsdStatusHistory.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of PQRSD_ASSIGNMENT_FIXTURES) {
      await transaction
        .insert(schema.pqrsdAssignments)
        .values(row)
        .onConflictDoUpdate({
          target: schema.pqrsdAssignments.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    for (const row of PQRSD_REPORT_FIXTURES) {
      await transaction
        .insert(schema.pqrsdReports)
        .values(row)
        .onConflictDoUpdate({
          target: schema.pqrsdReports.id,
          set: { ...row, updatedAt: new Date() },
        })
      rows += 1
    }

    await reconcilePqrsdSequence(transaction, 2026, 1)
    rows += 1

    return { rows }
  })
}
