import type { Job } from 'pg-boss'
import { describe, expect, it, vi } from 'vitest'
import { createEmailSendHandler } from './email-send.js'

const payload = {
  template: 'system.alert' as const,
  to: 'admin@example.test',
  dedupeKey: 'email-send-test',
  data: { message: 'Hola' },
}

function job(data: unknown): Job<unknown> {
  return { data } as unknown as Job<unknown>
}

describe('handler de envío de correo', () => {
  it('envía cada trabajo con el servicio de correo', async () => {
    const send = vi.fn(() => Promise.resolve({ deliveryId: '1', status: 'logged' as const }))
    const handler = createEmailSendHandler({ send })

    await handler([job(payload)])

    expect(send).toHaveBeenCalledWith(payload)
  })

  it('rechaza un trabajo con datos inválidos', async () => {
    const send = vi.fn(() => Promise.resolve({ deliveryId: '1', status: 'logged' as const }))
    const handler = createEmailSendHandler({ send })

    await expect(handler([job({ template: 'system.alert' })])).rejects.toThrow()
  })
})
