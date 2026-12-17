import type {
  Budget,
  BudgetDetail,
  BudgetItem,
  BudgetListQuery,
  CreateBudgetInput,
  CreateBudgetItemInput,
  PublicBudgetListQuery,
  UpdateBudgetInput,
  UpdateBudgetItemInput,
} from '@cpgmae/contracts/mission'
import type { AuditService } from '../auth/audit.js'
import type { MediaService } from '../media/media.service.js'
import type { Actor } from '../users/users.service.js'
import { AppError } from '../../http/errors/app-error.js'
import { paginationMeta, paginationOffset } from '../../http/pagination.js'
import type { createBudgetsRepository } from './budgets.repository.js'

type BudgetsRepository = ReturnType<typeof createBudgetsRepository>
type BudgetRow = NonNullable<Awaited<ReturnType<BudgetsRepository['findById']>>>
type ItemRow = Awaited<ReturnType<BudgetsRepository['itemsFor']>>[number]

export function budgetPath(year: number): string {
  return `/presupuesto/${year}`
}

function cents(value: string): bigint {
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole ?? '0') * 100n + BigInt(`${fraction}00`.slice(0, 2))
}

function money(value: bigint): string {
  return `${value / 100n}.${(value % 100n).toString().padStart(2, '0')}`
}

function sumsFor(items: ItemRow[]) {
  return items.reduce(
    (totals, item) => ({
      approved: totals.approved + cents(item.assignedAmount),
      executed: totals.executed + cents(item.executedAmount),
    }),
    { approved: 0n, executed: 0n },
  )
}

export function createBudgetsService({
  repository,
  mediaService,
  audit,
}: {
  repository: BudgetsRepository
  mediaService: MediaService
  audit: AuditService
}) {
  function toItem(row: ItemRow): BudgetItem {
    return {
      id: row.id,
      budgetId: row.budgetId,
      code: row.code,
      name: row.name,
      category: row.category as BudgetItem['category'],
      assignedAmount: row.assignedAmount,
      executedAmount: row.executedAmount,
      position: row.position,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  function toBudget(row: BudgetRow, items: ItemRow[]): Budget {
    const sums = sumsFor(items)
    return {
      id: row.id,
      year: row.year,
      approvedTotal: items.length === 0 ? row.approvedTotal : money(sums.approved),
      executedTotal: items.length === 0 ? row.executedTotal : money(sums.executed),
      notes: row.notes,
      mediaId: row.mediaId,
      url: budgetPath(row.year),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt?.toISOString() ?? null,
    }
  }

  async function detail(row: BudgetRow): Promise<BudgetDetail> {
    const items = await repository.itemsFor(row.id)
    return { ...toBudget(row, items), items: items.map(toItem) }
  }

  async function requireBudget(id: string) {
    const row = await repository.findById(id)
    if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el presupuesto.')
    if (row.deletedAt !== null) {
      throw new AppError('CONFLICT', 'El presupuesto está eliminado; restáuralo antes de editarlo.')
    }
    return row
  }

  async function assertYear(year: number, exceptId?: string) {
    if (await repository.yearExists(year, exceptId)) {
      throw new AppError('CONFLICT', 'Ya existe un presupuesto para ese año.')
    }
  }

  async function assertUrl(year: number, exceptId?: string) {
    if (await repository.isUrlReserved(budgetPath(year), exceptId)) {
      throw new AppError('CONFLICT', 'La URL del presupuesto ya está reservada.')
    }
  }

  async function assertMedia(mediaId: string | null | undefined) {
    if (mediaId == null) return
    const media = await mediaService.findById(mediaId)
    if (media === undefined || media.kind !== 'document') {
      throw new AppError('VALIDATION_ERROR', 'El medio del presupuesto debe ser un documento válido.')
    }
    await mediaService.setVisibility(mediaId, 'public')
  }

  function assertTotals(
    input: { approvedTotal?: string | null; executedTotal?: string | null },
    items: ItemRow[],
  ) {
    const sums = sumsFor(items)
    if (input.approvedTotal != null && money(cents(input.approvedTotal)) !== money(sums.approved)) {
      throw new AppError('VALIDATION_ERROR', 'El total aprobado no coincide con la suma de rubros.')
    }
    if (input.executedTotal != null && money(cents(input.executedTotal)) !== money(sums.executed)) {
      throw new AppError(
        'VALIDATION_ERROR',
        'El total ejecutado no coincide con la suma de rubros.',
      )
    }
  }

  async function recalc(budgetId: string) {
    const items = await repository.itemsFor(budgetId)
    if (items.length === 0) {
      await repository.updateTotals(budgetId, null, null)
      return
    }
    const sums = sumsFor(items)
    await repository.updateTotals(budgetId, money(sums.approved), money(sums.executed))
  }

  async function auditRecord(
    actor: Actor,
    action: string,
    entityType: string,
    entityId: string,
    after: Record<string, unknown>,
  ) {
    await audit.record({
      actorUserId: actor.userId,
      action,
      entityType,
      entityId,
      after,
      ipAddress: actor.ipAddress,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    })
  }

  return {
    listAdmin: async (query: BudgetListQuery) => {
      const { rows, total } = await repository.list({
        q: query.q,
        year: query.year,
        includeDeleted: query.includeDeleted,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      const budgets = await Promise.all(
        rows.map(async (row) => toBudget(row, await repository.itemsFor(row.id))),
      )
      return { items: budgets, meta: paginationMeta(query, total) }
    },
    listPublic: async (query: PublicBudgetListQuery) => {
      const { rows, total } = await repository.list({
        year: query.year,
        offset: paginationOffset(query),
        limit: query.pageSize,
      })
      const budgets = await Promise.all(
        rows.map(async (row) => toBudget(row, await repository.itemsFor(row.id))),
      )
      return { items: budgets, meta: paginationMeta(query, total) }
    },
    getById: async (id: string) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el presupuesto.')
      return detail(row)
    },
    getByYear: async (year: number) => {
      const row = await repository.findByYear(year)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el presupuesto.')
      return detail(row)
    },
    create: async (input: CreateBudgetInput, actor: Actor) => {
      await assertYear(input.year)
      await assertUrl(input.year)
      assertTotals(input, [])
      await assertMedia(input.mediaId)
      const row = await repository.create({
        year: input.year,
        approvedTotal: input.approvedTotal ?? null,
        executedTotal: input.executedTotal ?? null,
        notes: input.notes ?? null,
        mediaId: input.mediaId ?? null,
      })
      if (row === undefined)
        throw new AppError('INTERNAL_ERROR', 'No se pudo crear el presupuesto.')
      await auditRecord(actor, 'budget.created', 'budgets', row.id, { year: row.year })
      return detail(row)
    },
    update: async (id: string, input: UpdateBudgetInput, actor: Actor) => {
      const current = await requireBudget(id)
      const items = await repository.itemsFor(id)
      if (input.year !== undefined && input.year !== current.year) {
        await assertYear(input.year, id)
        await assertUrl(input.year, id)
      }
      assertTotals(input, items)
      if (input.mediaId !== undefined) await assertMedia(input.mediaId)
      const row = await repository.update(id, {
        ...(input.year === undefined ? {} : { year: input.year }),
        ...(input.approvedTotal === undefined ? {} : { approvedTotal: input.approvedTotal }),
        ...(input.executedTotal === undefined ? {} : { executedTotal: input.executedTotal }),
        ...(input.notes === undefined ? {} : { notes: input.notes }),
        ...(input.mediaId === undefined ? {} : { mediaId: input.mediaId }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el presupuesto.')
      if (input.year !== undefined && input.year !== current.year) {
        await repository.createRedirect(budgetPath(current.year), budgetPath(input.year))
      }
      await recalc(id)
      const updated = await repository.findById(id)
      if (updated === undefined) throw new AppError('NOT_FOUND', 'No se encontró el presupuesto.')
      await auditRecord(actor, 'budget.updated', 'budgets', id, { year: updated.year })
      return detail(updated)
    },
    delete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el presupuesto.')
      await repository.softDelete(id)
      await auditRecord(actor, 'budget.deleted', 'budgets', id, { deleted: true })
    },
    restore: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el presupuesto.')
      if (row.deletedAt === null) return detail(row)
      if (await repository.yearExists(row.year, id)) {
        throw new AppError('CONFLICT', 'El presupuesto ya fue reemplazado.')
      }
      if (await repository.isUrlReserved(budgetPath(row.year), id)) {
        throw new AppError('CONFLICT', 'La URL del presupuesto fue reasignada.')
      }
      const restored = await repository.restore(id)
      if (restored === undefined) throw new AppError('NOT_FOUND', 'No se encontró el presupuesto.')
      await auditRecord(actor, 'budget.restored', 'budgets', id, { deleted: false })
      return detail(restored)
    },
    addItem: async (budgetId: string, input: CreateBudgetItemInput, actor: Actor) => {
      const budget = await requireBudget(budgetId)
      if (await repository.itemCodeExists(budgetId, input.code)) {
        throw new AppError('CONFLICT', 'El código del rubro ya existe en el presupuesto.')
      }
      const position = input.position ?? (await repository.maxPosition(budgetId)) + 1
      const row = await repository.createItem({
        budgetId,
        code: input.code,
        name: input.name,
        category: input.category,
        assignedAmount: input.assignedAmount ?? '0.00',
        executedAmount: input.executedAmount ?? '0.00',
        position,
      })
      if (row === undefined) throw new AppError('INTERNAL_ERROR', 'No se pudo crear el rubro.')
      await recalc(budget.id)
      await auditRecord(actor, 'budget_item.created', 'budget_items', row.id, {
        budgetId,
        code: row.code,
      })
      return toItem(row)
    },
    updateItem: async (
      budgetId: string,
      itemId: string,
      input: UpdateBudgetItemInput,
      actor: Actor,
    ) => {
      const budget = await requireBudget(budgetId)
      const current = await repository.findItemById(itemId)
      if (current === undefined || current.budgetId !== budgetId || current.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró el rubro.')
      }
      if (input.code !== undefined && input.code !== current.code) {
        if (await repository.itemCodeExists(budgetId, input.code, itemId)) {
          throw new AppError('CONFLICT', 'El código del rubro ya existe en el presupuesto.')
        }
      }
      const row = await repository.updateItem(itemId, {
        ...(input.code === undefined ? {} : { code: input.code }),
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.category === undefined ? {} : { category: input.category }),
        ...(input.assignedAmount === undefined ? {} : { assignedAmount: input.assignedAmount }),
        ...(input.executedAmount === undefined ? {} : { executedAmount: input.executedAmount }),
        ...(input.position === undefined ? {} : { position: input.position }),
      })
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el rubro.')
      await recalc(budget.id)
      await auditRecord(actor, 'budget_item.updated', 'budget_items', itemId, {
        budgetId,
        code: row.code,
      })
      return toItem(row)
    },
    removeItem: async (budgetId: string, itemId: string, actor: Actor) => {
      const budget = await requireBudget(budgetId)
      const row = await repository.findItemById(itemId)
      if (row === undefined || row.budgetId !== budgetId || row.deletedAt !== null) {
        throw new AppError('NOT_FOUND', 'No se encontró el rubro.')
      }
      await repository.softDeleteItem(itemId)
      await recalc(budget.id)
      await auditRecord(actor, 'budget_item.deleted', 'budget_items', itemId, {
        budgetId,
        deleted: true,
      })
    },
    permanentDelete: async (id: string, actor: Actor) => {
      const row = await repository.findById(id)
      if (row === undefined) throw new AppError('NOT_FOUND', 'No se encontró el presupuesto.')
      if (row.deletedAt === null) {
        throw new AppError(
          'CONFLICT',
          'Primero retira el registro antes de eliminarlo definitivamente.',
        )
      }
      await repository.hardDelete(id, budgetPath(row.year))
      await audit.record({
        actorUserId: actor.userId,
        action: 'budget.purged',
        entityType: 'budgets',
        entityId: id,
        after: { purged: true },
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      })
    },
  }
}

export type BudgetsService = ReturnType<typeof createBudgetsService>
