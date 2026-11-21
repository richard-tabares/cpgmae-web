import { sitemapResponseSchema } from '@cpgmae/contracts/content'
import type { Request, Response } from 'express'
import type { SitemapService } from './sitemap.service.js'

export function createSitemapController(service: SitemapService) {
  return {
    list: async (_request: Request, response: Response): Promise<void> => {
      const urls = await service.list()
      response.status(200).json(sitemapResponseSchema.parse({ data: { urls }, meta: {} }))
    },
  }
}
