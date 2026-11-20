import type { Request, Response } from 'express'
import { healthResponseSchema } from '@cpgmae/contracts'
import type { HealthService } from './health.service.js'

export function createHealthController(healthService: HealthService) {
  return (_request: Request, response: Response): void => {
    const payload = healthResponseSchema.parse({
      data: healthService.getHealth(),
      meta: {},
    })

    response.setHeader('Cache-Control', 'no-store')
    response.status(200).json(payload)
  }
}
