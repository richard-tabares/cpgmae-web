import { describe, expect, it } from 'vitest'
import { createBudgetSchema } from './budgets.js'
import { createContractSchema } from './contracts.js'
import { createDatasetResourceSchema, createDatasetSchema } from './datasets.js'
import { createNormSchema, createPublicNormCommentSchema } from './norms.js'
import { createPlanSchema } from './plans.js'
import { createProjectSchema } from './projects.js'
import { createReportSchema } from './reports.js'
import { createTransparencyItemSchema } from './transparency.js'

describe('contratos de información misional', () => {
  it('valida contratos con valor no negativo y enlace SECOP HTTP', () => {
    const base = {
      contractType: 'contrato',
      number: 'CT-1',
      object: 'Objeto',
      contractor: 'Proveedor',
      value: '1000.50',
      status: 'celebrado',
      slug: 'contrato-1',
    }
    expect(createContractSchema.safeParse(base).success).toBe(true)
    expect(createContractSchema.safeParse({ ...base, value: '-1' }).success).toBe(false)
    expect(createContractSchema.safeParse({ ...base, value: '1.999' }).success).toBe(false)
    expect(
      createContractSchema.safeParse({ ...base, secopUrl: 'ftp://example.test' }).success,
    ).toBe(false)
    expect(
      createContractSchema.safeParse({ ...base, secopUrl: 'https://example.test' }).success,
    ).toBe(true)
  })

  it('valida normas por tipo, año y URL oficial', () => {
    const base = {
      type: 'ley',
      number: '123',
      year: 2026,
      issuingEntity: 'Entidad',
      epigraph: 'Epígrafe',
      publicationDate: '2026-01-01',
      slug: 'ley-123',
    }
    expect(createNormSchema.safeParse(base).success).toBe(true)
    expect(createNormSchema.safeParse({ ...base, type: 'otro-tipo' }).success).toBe(false)
    expect(createNormSchema.safeParse({ ...base, year: 1800 }).success).toBe(false)
    expect(createNormSchema.safeParse({ ...base, officialUrl: 'mailto:a@test.test' }).success).toBe(
      false,
    )
  })

  it('valida el tipo de contenido de Transparencia y el correo ciudadano', () => {
    expect(
      createTransparencyItemSchema.safeParse({
        subsectionId: '123e4567-e89b-42d3-a456-426614174000',
        contentType: 'norm',
        contentId: '223e4567-e89b-42d3-a456-426614174000',
      }).success,
    ).toBe(true)
    expect(
      createTransparencyItemSchema.safeParse({
        subsectionId: '123e4567-e89b-42d3-a456-426614174000',
        contentType: 'news',
        contentId: '223e4567-e89b-42d3-a456-426614174000',
      }).success,
    ).toBe(false)
    expect(
      createTransparencyItemSchema.safeParse({
        subsectionId: '123e4567-e89b-42d3-a456-426614174000',
        contentType: 'link',
        title: 'Portal',
        url: 'https://example.test',
      }).success,
    ).toBe(true)
    expect(
      createTransparencyItemSchema.safeParse({
        subsectionId: '123e4567-e89b-42d3-a456-426614174000',
        contentType: 'link',
        title: 'Portal',
        url: 'javascript:alert(1)',
      }).success,
    ).toBe(false)
    expect(
      createPublicNormCommentSchema.safeParse({
        parentId: '223e4567-e89b-42d3-a456-426614174000',
        authorName: 'Ciudadanía',
        authorEmail: 'correo-invalido',
        body: 'Comentario',
      }).success,
    ).toBe(false)
  })

  it('valida planeación, presupuesto y datos abiertos', () => {
    expect(
      createPlanSchema.safeParse({
        type: 'plan_accion',
        name: 'Plan',
        period: '2026',
        year: 2026,
        slug: 'plan-2026',
      }).success,
    ).toBe(true)
    expect(
      createPlanSchema.safeParse({
        type: 'otro-invalido',
        name: 'Plan',
        period: '2026',
        year: 2026,
        slug: 'plan-2026',
      }).success,
    ).toBe(false)
    expect(
      createProjectSchema.safeParse({
        name: 'Proyecto',
        status: 'en_ejecucion',
        year: 2026,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        slug: 'proyecto',
      }).success,
    ).toBe(true)
    expect(
      createProjectSchema.safeParse({
        name: 'Proyecto',
        status: 'invalido',
        year: 2026,
        slug: 'proyecto',
      }).success,
    ).toBe(false)
    expect(
      createPlanSchema.safeParse({
        type: 'plan_accion',
        name: 'Plan',
        period: '2026',
        slug: 'plan-2026',
      }).success,
    ).toBe(false)
    expect(
      createPlanSchema.safeParse({
        type: 'plan_accion',
        name: 'Plan',
        period: '2026',
        year: 1800,
        slug: 'plan-2026',
      }).success,
    ).toBe(false)
    expect(
      createProjectSchema.safeParse({
        name: 'Proyecto',
        status: 'en_ejecucion',
        slug: 'proyecto',
      }).success,
    ).toBe(false)
    expect(
      createProjectSchema.safeParse({
        name: 'Proyecto',
        status: 'en_ejecucion',
        year: 2101,
        slug: 'proyecto',
      }).success,
    ).toBe(false)
    expect(
      createReportSchema.safeParse({
        type: 'informe_gestion',
        title: 'Informe',
        year: 2026,
        publicationDate: '2026-02-20',
        slug: 'informe',
      }).success,
    ).toBe(true)
    expect(
      createReportSchema.safeParse({
        type: 'informe_gestion',
        title: 'Informe',
        publicationDate: '2026-02-20',
        slug: 'informe',
      }).success,
    ).toBe(false)
    expect(
      createReportSchema.safeParse({
        type: 'informe_gestion',
        title: 'Informe',
        year: 1899,
        publicationDate: '2026-02-20',
        slug: 'informe',
      }).success,
    ).toBe(false)
    expect(createBudgetSchema.safeParse({ year: 2026, approvedTotal: '1000.00' }).success).toBe(
      true,
    )
    expect(
      createBudgetSchema.safeParse({
        year: 2026,
        mediaId: '123e4567-e89b-42d3-a456-426614174000',
      }).success,
    ).toBe(true)
    expect(createBudgetSchema.safeParse({ year: 2026, mediaId: 'no-es-uuid' }).success).toBe(false)
    expect(createBudgetSchema.safeParse({ year: 2026, approvedTotal: '-1' }).success).toBe(false)
    expect(
      createDatasetSchema.safeParse({
        name: 'Dataset',
        slug: 'dataset',
        formats: ['CSV'],
        license: 'CC-BY-4.0',
        datosGovUrl: 'https://www.datos.gov.co/',
      }).success,
    ).toBe(true)
    expect(
      createDatasetSchema.safeParse({
        name: 'Dataset',
        slug: 'dataset',
        formats: [],
        license: 'CC-BY-4.0',
      }).success,
    ).toBe(false)
    expect(
      createDatasetSchema.safeParse({
        name: 'Dataset',
        slug: 'dataset',
        formats: ['CSV'],
        license: 'CC-BY-4.0',
        datosGovUrl: 'ftp://example.test',
      }).success,
    ).toBe(false)
    expect(createDatasetResourceSchema.safeParse({ name: 'Recurso', format: 'CSV' }).success).toBe(
      false,
    )
    expect(
      createDatasetResourceSchema.safeParse({
        name: 'Recurso',
        format: 'CSV',
        url: 'https://example.test/data.csv',
      }).success,
    ).toBe(true)
  })
})
