import type { Server } from 'node:http'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from './app.js'

let server: Server
let baseUrl: string

beforeAll(async () => {
  server = createApp().listen(0, '127.0.0.1')
  await new Promise<void>((resolve) => {
    server.once('listening', resolve)
  })

  const address = server.address()
  if (address === null || typeof address === 'string') {
    throw new Error('No se pudo obtener el puerto de prueba')
  }

  baseUrl = `http://127.0.0.1:${address.port}`
})

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error)
        return
      }
      resolve()
    })
  })
})

describe('GET /', () => {
  it('responde el humo de la API', async () => {
    const response = await fetch(`${baseUrl}/`)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      service: 'cpgmae-api',
      status: 'ok',
    })
  })
})
