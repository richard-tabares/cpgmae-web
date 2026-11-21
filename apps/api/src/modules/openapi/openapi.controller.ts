import type { Request, Response } from 'express'
import { openApiDocument } from './document.js'

export function createOpenApiController() {
  return {
    get: (_request: Request, response: Response): void => {
      response.setHeader('Cache-Control', 'no-store')
      response.status(200).json(openApiDocument)
    },
  }
}
