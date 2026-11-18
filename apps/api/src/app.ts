import express from 'express'
import type { Express } from 'express'

export function createApp(): Express {
  const app = express()

  app.disable('x-powered-by')
  app.get('/', (_request, response) => {
    response.json({ service: 'cpgmae-api', status: 'ok' })
  })

  return app
}
