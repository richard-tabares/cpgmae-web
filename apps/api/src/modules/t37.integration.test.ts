import { and, eq } from 'drizzle-orm'
import pino from 'pino'
import { describe, expect, it } from 'vitest'
import * as schema from '../db/schema/index.js'
import { withRollbackTransaction } from '../db/test/helpers.js'
import { createAuditService } from './auth/audit.js'
import { createBudgetsRepository } from './budgets/budgets.repository.js'
import { createBudgetsService } from './budgets/budgets.service.js'
import { createDatasetsRepository } from './datasets/datasets.repository.js'
import { createDatasetsService } from './datasets/datasets.service.js'
import { createMediaRepository } from './media/media.repository.js'
import { createMediaService } from './media/media.service.js'
import { createPlansRepository } from './plans/plans.repository.js'
import { createPlansService } from './plans/plans.service.js'
import { createProjectsRepository } from './projects/projects.repository.js'
import { createProjectsService } from './projects/projects.service.js'
import { createReportsRepository } from './reports/reports.repository.js'
import { createReportsService } from './reports/reports.service.js'

type Db = Parameters<Parameters<typeof withRollbackTransaction>[0]>[0]

function services(db: Db) {
  const audit = createAuditService({ db, logger: pino({ level: 'silent' }) })
  const mediaService = createMediaService({
    repository: createMediaRepository(db),
    audit,
    uploadDir: '/tmp/cpgmae-t37',
  })
  return {
    plans: createPlansService({
      repository: createPlansRepository(db),
      mediaService,
      audit,
    }),
    budgets: createBudgetsService({
      repository: createBudgetsRepository(db),
      mediaService,
      audit,
    }),
    reports: createReportsService({
      repository: createReportsRepository(db),
      mediaService,
      audit,
    }),
    projects: createProjectsService({
      repository: createProjectsRepository(db),
      mediaService,
      audit,
    }),
    datasets: createDatasetsService({
      repository: createDatasetsRepository(db),
      mediaService,
      audit,
    }),
  }
}

async function seed(db: Db) {
  const [user] = await db
    .insert(schema.users)
    .values({ name: 'Editor T3.7', email: 'editor-t37@example.test' })
    .returning({ id: schema.users.id })
  if (user === undefined) throw new Error('No se creó el usuario.')
  const [media] = await db
    .insert(schema.media)
    .values({
      storageKey: 'fixtures/t37.pdf',
      originalName: 't37.pdf',
      mimeType: 'application/pdf',
      extension: 'pdf',
      sizeBytes: 2048,
      checksumSha256: 'e'.repeat(64),
      kind: 'document',
      visibility: 'private',
    })
    .returning({ id: schema.media.id })
  if (media === undefined) throw new Error('No se creó el medio.')
  return { userId: user.id, mediaId: media.id }
}

async function search(db: Db, contentType: string, contentId: string) {
  const [row] = await db
    .select()
    .from(schema.searchDocuments)
    .where(
      and(
        eq(schema.searchDocuments.contentType, contentType),
        eq(schema.searchDocuments.contentId, contentId),
      ),
    )
  return row
}

describe('planeación, presupuesto, informes, proyectos y datos abiertos', () => {
  it('gestiona planes, informes y proyectos con búsqueda y 301', async () => {
    await withRollbackTransaction(async (db) => {
      const { userId, mediaId } = await seed(db)
      const { plans, reports, projects } = services(db)
      const actor = { userId }

      const plan = await plans.create(
        {
          type: 'plan_accion',
          name: 'Plan T3.7',
          period: '2026-2027',
          year: 2026,
          validityStart: '2026-01-01',
          validityEnd: '2027-12-31',
          mediaId,
          slug: 'plan-t37',
        },
        actor,
      )
      expect(plan.year).toBe(2026)
      expect(
        (await plans.listPublic({ type: 'plan_accion', year: 2026, page: 1, pageSize: 20 })).items,
      ).toHaveLength(1)
      expect(
        (await plans.listPublic({ type: 'plan_accion', year: 2027, page: 1, pageSize: 20 })).items,
      ).toHaveLength(0)
      await plans.update(plan.id, { slug: 'plan-t37-2' }, actor)
      const [redirect] = await db
        .select()
        .from(schema.redirects)
        .where(eq(schema.redirects.fromPath, '/planes-y-proyectos/planes/plan-t37'))
      expect(redirect?.toPath).toBe('/planes-y-proyectos/planes/plan-t37-2')
      expect((await search(db, 'plan', plan.id))?.sectionCode).toBe('planeacion')

      const report = await reports.create(
        {
          type: 'rendicion_cuentas',
          title: 'Informe T3.7',
          period: '2026',
          year: 2026,
          publicationDate: '2026-03-01',
          mediaId,
          slug: 'informe-t37',
        },
        actor,
      )
      expect(report.year).toBe(2026)
      expect(
        (
          await reports.listPublic({
            type: 'rendicion_cuentas',
            period: '2026',
            year: 2026,
            page: 1,
            pageSize: 20,
          })
        ).items,
      ).toHaveLength(1)
      expect(
        (
          await reports.listPublic({
            type: 'rendicion_cuentas',
            year: 2027,
            page: 1,
            pageSize: 20,
          })
        ).items,
      ).toHaveLength(0)
      expect((await search(db, 'report', report.id))?.title).toBe('Informe T3.7')

      const project = await projects.create(
        {
          name: 'Proyecto T3.7',
          descriptionHtml: '<p>Descripción <strong>segura</strong></p>',
          status: 'en_ejecucion',
          year: 2026,
          startDate: '2026-01-01',
          endDate: '2026-12-31',
          budget: '1500.50',
          mediaId,
          slug: 'proyecto-t37',
        },
        actor,
      )
      expect(project.descriptionText).toBe('Descripción segura')
      await expect(
        projects.create(
          {
            name: 'Proyecto inválido',
            status: 'en_ejecucion',
            year: 2026,
            startDate: '2026-12-31',
            endDate: '2026-01-01',
            slug: 'proyecto-invalido',
          },
          actor,
        ),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
      expect(project.year).toBe(2026)
      expect(
        (await projects.listPublic({ status: 'en_ejecucion', year: 2026, page: 1, pageSize: 20 }))
          .items,
      ).toHaveLength(1)
      expect(
        (await projects.listPublic({ status: 'en_ejecucion', year: 2027, page: 1, pageSize: 20 }))
          .items,
      ).toHaveLength(0)
      expect((await search(db, 'project', project.id))?.sectionCode).toBe('planeacion')

      await plans.delete(plan.id, actor)
      expect(await search(db, 'plan', plan.id)).toBeUndefined()
      await plans.restore(plan.id, actor)
      expect((await plans.getById(plan.id)).slug).toBe('plan-t37-2')
    })
  })

  it('gestiona presupuestos con rubros y totales calculados', async () => {
    await withRollbackTransaction(async (db) => {
      const { userId, mediaId } = await seed(db)
      const { budgets } = services(db)
      const actor = { userId }

      const budget = await budgets.create({ year: 2026, notes: 'Presupuesto T3.7', mediaId }, actor)
      await budgets.addItem(
        budget.id,
        {
          code: '1.1',
          name: 'Gastos',
          category: 'gasto',
          assignedAmount: '100.00',
          executedAmount: '50.00',
        },
        actor,
      )
      await budgets.addItem(
        budget.id,
        {
          code: '2.1',
          name: 'Ingresos',
          category: 'ingreso',
          assignedAmount: '200.00',
          executedAmount: '100.00',
        },
        actor,
      )
      await expect(
        budgets.addItem(budget.id, { code: '1.1', name: 'Duplicado', category: 'gasto' }, actor),
      ).rejects.toMatchObject({ code: 'CONFLICT' })
      const detail = await budgets.getByYear(2026)
      expect(detail.approvedTotal).toBe('300.00')
      expect(detail.executedTotal).toBe('150.00')
      expect(detail.items).toHaveLength(2)
      await expect(
        budgets.update(budget.id, { approvedTotal: '1.00' }, actor),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
      await expect(budgets.create({ year: 2026 }, actor)).rejects.toMatchObject({
        code: 'CONFLICT',
      })
      const indexed = await search(db, 'budget', budget.id)
      expect(indexed).toMatchObject({
        title: 'Presupuesto 2026',
        url: '/presupuesto/2026',
        sectionCode: 'planeacion',
      })
      await budgets.update(budget.id, { year: 2027 }, actor)
      expect((await search(db, 'budget', budget.id))?.url).toBe('/presupuesto/2027')
      await budgets.delete(budget.id, actor)
      expect(await search(db, 'budget', budget.id)).toBeUndefined()
    })
  })

  it('gestiona datasets y recursos ordenados', async () => {
    await withRollbackTransaction(async (db) => {
      const { userId, mediaId } = await seed(db)
      const { datasets } = services(db)
      const actor = { userId }

      const dataset = await datasets.create(
        {
          name: 'Dataset T3.7',
          slug: 'dataset-t37',
          description: 'Datos abiertos',
          formats: ['CSV', 'JSON'],
          license: 'CC-BY-4.0',
          datosGovUrl: 'https://www.datos.gov.co/',
          publicationDate: '2026-04-01',
        },
        actor,
      )
      await datasets.addResource(
        dataset.id,
        { name: 'Zeta', format: 'CSV', url: 'https://example.test/z.csv' },
        actor,
      )
      await datasets.addResource(dataset.id, { name: 'Alfa', format: 'PDF', mediaId }, actor)
      const detail = await datasets.getBySlug('dataset-t37')
      expect(detail.resources.map((resource) => resource.name)).toEqual(['Alfa', 'Zeta'])
      expect(detail.resources[0]?.mediaOriginalName).toBe('t37.pdf')
      await expect(
        datasets.addResource(dataset.id, { name: 'Sin fuente', format: 'CSV' }, actor),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
      expect(
        (await datasets.listPublic({ format: 'CSV', year: 2026, page: 1, pageSize: 20 })).items,
      ).toHaveLength(1)
      expect((await search(db, 'dataset', dataset.id))?.url).toBe('/datos-abiertos/dataset-t37')
      await datasets.update(dataset.id, { slug: 'dataset-t37-2' }, actor)
      const [redirect] = await db
        .select()
        .from(schema.redirects)
        .where(eq(schema.redirects.fromPath, '/datos-abiertos/dataset-t37'))
      expect(redirect?.toPath).toBe('/datos-abiertos/dataset-t37-2')
    })
  })
})
