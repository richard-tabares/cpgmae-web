import type { Request, Response } from 'express'
import { readinessResponseSchema } from '@cpgmae/contracts'
import type { ReadinessService } from './readiness.service.js'

export function createReadinessController(readinessService: ReadinessService) {
  return async (_request: Request, response: Response): Promise<void> => {
    const data = await readinessService.getReadiness()
    const payload = readinessResponseSchema.parse({ data, meta: {} })

    response.setHeader('Cache-Control', 'no-store')
    response.status(200).json(payload)
  }
}
