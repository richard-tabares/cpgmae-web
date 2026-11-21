import { describe, expect, it } from 'vitest'
import { renderEmail } from './templates.js'

describe('renderEmail', () => {
  it('renderiza el acuse de PQRSD con radicado y código', () => {
    const email = renderEmail({
      template: 'pqrsd.received',
      data: {
        requesterName: 'Ana',
        radicado: 'PQRSD-2026-000001',
        consultCode: 'ABCDEF1234567890',
        dueAt: '2026-12-11T23:59:59.000Z',
        consultUrl: 'https://example.test/pqrsd/PQRSD-2026-000001',
      },
    })

    expect(email.subject).toContain('PQRSD-2026-000001')
    expect(email.text).toContain('ABCDEF1234567890')
    expect(email.html).toContain('https://example.test/pqrsd/PQRSD-2026-000001')
  })

  it('escapa el contenido dinámico en HTML', () => {
    const email = renderEmail({
      template: 'system.alert',
      data: { message: '<script>alert("x")</script>' },
    })

    expect(email.html).not.toContain('<script>')
    expect(email.html).toContain('&lt;script&gt;')
  })

  it('renderiza el enlace de restablecimiento', () => {
    const email = renderEmail({
      template: 'user.reset_password',
      data: {
        name: 'Administrador',
        url: 'https://example.test/reset?token=abc',
        expiresInMinutes: 60,
      },
    })

    expect(email.subject).toContain('Restablece')
    expect(email.text).toContain('https://example.test/reset?token=abc')
  })

  it('renderiza la alerta de vencimiento', () => {
    const email = renderEmail({
      template: 'pqrsd.overdue',
      data: {
        radicado: 'PQRSD-2026-000002',
        type: 'peticion',
        dueAt: '2026-12-11T23:59:59.000Z',
      },
    })

    expect(email.subject).toContain('vencida')
    expect(email.text).toContain('Sin responsable asignado')
  })

  it('renderiza la respuesta de PQRSD', () => {
    const email = renderEmail({
      template: 'pqrsd.response',
      data: {
        requesterName: 'Ana',
        radicado: 'PQRSD-2026-000003',
        statusUrl: 'https://example.test/pqrsd/PQRSD-2026-000003',
      },
    })

    expect(email.text).toContain('respuesta disponible')
  })

  it('renderiza la prórroga de una PQRSD', () => {
    const email = renderEmail({
      template: 'pqrsd.extension',
      data: {
        requesterName: 'Ana',
        radicado: 'PQRSD-2026-000004',
        dueAt: '2026-12-20T04:59:59.999Z',
        statusUrl: 'https://example.test/pqrsd/PQRSD-2026-000004',
      },
    })

    expect(email.subject).toContain('Prórroga')
    expect(email.text).toContain('2026-12-20T04:59:59.999Z')
  })

  it('renderiza la verificación de correo', () => {
    const email = renderEmail({
      template: 'user.verify_email',
      data: {
        name: 'Administrador',
        url: 'https://example.test/verify?token=abc',
      },
    })

    expect(email.text).toContain('Confirma tu correo')
  })
})
