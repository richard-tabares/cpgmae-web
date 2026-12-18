import { render, screen, within } from '@testing-library/react'
import type { Event } from '@cpgmae/contracts/content'
import { describe, expect, it } from 'vitest'
import { EventCalendarSections, EventList } from './event-list'

function event(overrides: Partial<Event> & Pick<Event, 'id' | 'title' | 'status'>): Event {
  return {
    slug: overrides.id,
    descriptionHtml: null,
    descriptionText: null,
    startAt: '2026-01-15T15:00:00.000Z',
    endAt: null,
    allDay: false,
    location: null,
    virtualUrl: null,
    coverMediaId: null,
    url: `/eventos/${overrides.id}`,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    ...overrides,
  }
}

describe('EventList', () => {
  it('muestra fecha, título enlazado, ubicación y etiqueta de estado', () => {
    render(
      <EventList
        items={[
          event({
            id: 'en-curso',
            title: 'Taller de minería',
            status: 'ongoing',
            location: 'Sede principal',
          }),
          event({ id: 'pasado', title: 'Jornada pasada', status: 'past' }),
          event({ id: 'futuro', title: 'Jornada futura', status: 'upcoming' }),
        ]}
      />,
    )

    const ongoing = screen.getByRole('link', { name: 'Taller de minería' })
    expect(ongoing).toHaveAttribute('href', '/eventos/en-curso')
    expect(screen.getByText('Sede principal')).toBeInTheDocument()
    expect(screen.getByText('En curso')).toBeInTheDocument()
    expect(screen.getByText('Finalizada')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('Jornada futura').closest('li')).not.toHaveTextContent('Finalizada')
  })

  it('renderiza la fecha con elemento time', () => {
    render(
      <EventList
        items={[
          event({
            id: 'uno',
            title: 'Evento',
            status: 'upcoming',
            startAt: '2026-03-01T15:00:00.000Z',
          }),
        ]}
      />,
    )
    const time = screen.getByRole('listitem').querySelector('time')
    expect(time).toHaveAttribute('datetime', '2026-03-01T15:00:00.000Z')
    expect(time).not.toBeEmptyDOMElement()
  })
})

describe('EventCalendarSections', () => {
  it('muestra ambas subsecciones con sus actividades', () => {
    render(
      <EventCalendarSections
        upcoming={[event({ id: 'futuro', title: 'Próximo', status: 'upcoming' })]}
        past={[event({ id: 'pasado', title: 'Pasado', status: 'past' })]}
      />,
    )

    const upcoming = screen.getByRole('region', { name: 'Próximas' })
    expect(within(upcoming).getByRole('link', { name: 'Próximo' })).toBeInTheDocument()
    const past = screen.getByRole('region', { name: 'Actividades pasadas' })
    expect(within(past).getByRole('link', { name: 'Pasado' })).toBeInTheDocument()
  })

  it('muestra solo la subsección con datos cuando la otra está vacía', () => {
    render(
      <EventCalendarSections
        upcoming={[]}
        past={[event({ id: 'pasado', title: 'Pasado', status: 'past' })]}
      />,
    )

    expect(screen.queryByRole('heading', { name: 'Próximas' })).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Actividades pasadas' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('No hay actividades registradas')).not.toBeInTheDocument()
  })

  it('muestra estado vacío genérico cuando no hay actividades', () => {
    render(<EventCalendarSections upcoming={[]} past={[]} />)
    expect(screen.getByText('No hay actividades registradas')).toBeInTheDocument()
  })

  it('respeta el nivel de encabezado recibido', () => {
    render(
      <EventCalendarSections
        headingLevel={3}
        upcoming={[event({ id: 'futuro', title: 'Próximo', status: 'upcoming' })]}
        past={[event({ id: 'pasado', title: 'Pasado', status: 'past' })]}
      />,
    )

    expect(screen.getByRole('heading', { level: 3, name: 'Próximas' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: 'Actividades pasadas' }),
    ).toBeInTheDocument()
  })
})
