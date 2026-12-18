import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {
  TransparencyItem,
  TransparencyLandingSection,
} from '@cpgmae/contracts/mission'
import { describe, expect, it } from 'vitest'
import { TransparencyAccordion } from './transparency-accordion'

const SECTION_ID = '123e4567-e89b-42d3-a456-426614174000'
const SECOND_SECTION_ID = '223e4567-e89b-42d3-a456-426614174000'
const ITEM_ID = '323e4567-e89b-42d3-a456-426614174000'

function item(overrides: Partial<TransparencyItem> = {}): TransparencyItem {
  return {
    id: ITEM_ID,
    sectionId: SECTION_ID,
    contentType: 'page',
    contentId: '423e4567-e89b-42d3-a456-426614174000',
    position: 0,
    contentTitle: 'Primer contenido',
    contentSummary: null,
    contentUrl: '/institucional/primero',
    contentPublishedAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function section(
  overrides: Partial<TransparencyLandingSection> = {},
): TransparencyLandingSection {
  return {
    id: SECTION_ID,
    code: 'info-entidad',
    name: 'Información de la entidad',
    description: 'Datos institucionales.',
    position: 1,
    isMandatory: true,
    legalBasis: 'Resolución 1519 de 2020',
    notApplicable: false,
    justification: null,
    itemCount: 1,
    recentItems: [],
    items: [item()],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('TransparencyAccordion', () => {
  it('inicia contraído y expone la relación ARIA entre control y panel', () => {
    render(<TransparencyAccordion sections={[section()]} />)

    const trigger = screen.getByRole('button', { name: /Información de la entidad/ })
    const panelId = trigger.getAttribute('aria-controls')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(panelId).not.toBeNull()
    const panel = document.getElementById(panelId ?? '')
    expect(panel?.hidden).toBe(true)
    expect(panel).toHaveAttribute('aria-labelledby', trigger.id)
    expect(screen.getByText('Primer contenido')).not.toBeVisible()
  })

  it('expande una sección, contrae las demás y permite cerrar la abierta', async () => {
    const user = userEvent.setup()
    render(
      <TransparencyAccordion
        sections={[
          section(),
          section({
            id: SECOND_SECTION_ID,
            code: 'normatividad',
            name: 'Normatividad',
            position: 2,
            itemCount: 0,
            items: [],
          }),
        ]}
      />,
    )

    const first = screen.getByRole('button', { name: /Información de la entidad/ })
    const second = screen.getByRole('button', { name: /Normatividad/ })

    await user.click(first)
    expect(first).toHaveAttribute('aria-expanded', 'true')
    expect(second).toHaveAttribute('aria-expanded', 'false')

    await user.click(second)
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(second).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Esta sección aún no tiene ítems publicados.')).toBeVisible()

    await user.click(second)
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(second).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Esta sección aún no tiene ítems publicados.')).not.toBeVisible()
  })

  it('muestra todos los ítems, sus enlaces y el enlace Ver sección al expandir', async () => {
    const user = userEvent.setup()
    render(
      <TransparencyAccordion
        sections={[
          section({
            itemCount: 2,
            items: [
              item({ contentTitle: 'Segundo contenido', contentUrl: '/institucional/segundo' }),
              item({
                id: '523e4567-e89b-42d3-a456-426614174000',
                contentTitle: 'Primer contenido',
                contentUrl: '/institucional/primero',
              }),
            ],
          }),
        ]}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Información de la entidad/ }))

    expect(screen.getByText('Datos institucionales.')).toBeVisible()
    expect(screen.getByText('2 ítems publicados')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Segundo contenido' })).toHaveAttribute(
      'href',
      '/institucional/segundo',
    )
    expect(screen.getByRole('link', { name: 'Primer contenido' })).toHaveAttribute(
      'href',
      '/institucional/primero',
    )
    expect(screen.getByRole('link', { name: 'Ver sección' })).toHaveAttribute(
      'href',
      '/transparencia/info-entidad',
    )
  })

  it('muestra la justificación cuando una sección no aplica', async () => {
    const user = userEvent.setup()
    render(
      <TransparencyAccordion
        sections={[
          section({
            notApplicable: true,
            justification: 'No aplica por la naturaleza de la entidad.',
            itemCount: 0,
            items: [],
          }),
        ]}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Información de la entidad/ }))

    expect(screen.getByText('No aplica')).toBeVisible()
    expect(screen.getByText('No aplica por la naturaleza de la entidad.')).toBeVisible()
    expect(screen.queryByText('Esta sección aún no tiene ítems publicados.')).not.toBeInTheDocument()
  })
})
