import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {
  TransparencyItem,
  TransparencyLandingSection,
  TransparencyLandingSubsection,
} from '@cpgmae/contracts/mission'
import { describe, expect, it } from 'vitest'
import { TransparencyAccordion } from './transparency-accordion'

const SECTION_ID = '123e4567-e89b-42d3-a456-426614174000'
const SECOND_SECTION_ID = '223e4567-e89b-42d3-a456-426614174000'
const SUBSECTION_ID = '323e4567-e89b-42d3-a456-426614174000'
const ITEM_ID = '423e4567-e89b-42d3-a456-426614174000'

function item(overrides: Partial<TransparencyItem> = {}): TransparencyItem {
  return {
    id: ITEM_ID,
    subsectionId: SUBSECTION_ID,
    contentType: 'page',
    contentId: '523e4567-e89b-42d3-a456-426614174000',
    position: 0,
    contentTitle: 'Primer contenido',
    contentSummary: null,
    contentUrl: '/institucional/primero',
    contentPublishedAt: '2026-01-01T00:00:00.000Z',
    isExternal: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function subsection(
  overrides: Partial<TransparencyLandingSubsection> = {},
): TransparencyLandingSubsection {
  return {
    id: SUBSECTION_ID,
    sectionId: SECTION_ID,
    name: 'Información general',
    description: 'Datos institucionales.',
    position: 0,
    itemCount: 1,
    recentItems: [item()],
    items: [item()],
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
    recentItems: [item()],
    subsections: [subsection()],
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
    expect(screen.getByRole('link', { name: /Información general/, hidden: true })).not.toBeVisible()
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
            recentItems: [],
            subsections: [],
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
    expect(screen.getByText('Esta sección aún no tiene subsecciones publicadas.')).toBeVisible()

    await user.click(second)
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(second).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Esta sección aún no tiene subsecciones publicadas.')).not.toBeVisible()
  })

  it('muestra cada subsección como un único enlace según el tipo de ítem', async () => {
    const user = userEvent.setup()
    render(
      <TransparencyAccordion
        sections={[
          section({
            itemCount: 3,
            subsections: [
              subsection({
                description: 'Enlace externo.',
                items: [
                  item({
                    contentTitle: 'Sitio externo',
                    contentUrl: 'https://example.test',
                    isExternal: true,
                  }),
                ],
              }),
              subsection({
                id: '623e4567-e89b-42d3-a456-426614174000',
                name: 'Subsección interna',
                description: 'Página interna.',
                position: 1,
                items: [item({ contentUrl: '/institucional/primero' })],
              }),
              subsection({
                id: '723e4567-e89b-42d3-a456-426614174000',
                name: 'Subsección de medio',
                description: 'Documento abierto.',
                position: 2,
                items: [
                  item({
                    contentType: 'media',
                    contentUrl: '/api/v1/media/623e4567-e89b-42d3-a456-426614174000',
                  }),
                ],
              }),
              subsection({
                id: '823e4567-e89b-42d3-a456-426614174000',
                name: 'Subsección vacía',
                description: null,
                position: 3,
                itemCount: 0,
                recentItems: [],
                items: [],
              }),
            ],
          }),
        ]}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Información de la entidad/ }))

    const external = screen.getByRole('link', { name: /Información general/, hidden: true })
    expect(external).toHaveAttribute('href', 'https://example.test')
    expect(external).toHaveAttribute('target', '_blank')
    expect(external).toHaveAttribute('rel', 'noopener noreferrer')

    const internal = screen.getByRole('link', { name: /Subsección interna/ })
    expect(internal).toHaveAttribute('href', '/institucional/primero')
    expect(internal).not.toHaveAttribute('target')

    const media = screen.getByRole('link', { name: /Subsección de medio/ })
    expect(media).toHaveAttribute(
      'href',
      '/api/v1/media/623e4567-e89b-42d3-a456-426614174000',
    )
    expect(media).toHaveAttribute('target', '_blank')

    expect(screen.queryByRole('link', { name: /Subsección vacía/ })).not.toBeInTheDocument()
    expect(screen.getByText('Esta subsección aún no tiene contenido publicado.')).toBeVisible()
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
            recentItems: [],
            subsections: [],
          }),
        ]}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Información de la entidad/ }))

    expect(screen.getByText('No aplica')).toBeVisible()
    expect(screen.getByText('No aplica por la naturaleza de la entidad.')).toBeVisible()
    expect(
      screen.queryByText('Esta sección aún no tiene subsecciones publicadas.'),
    ).not.toBeInTheDocument()
  })
})
