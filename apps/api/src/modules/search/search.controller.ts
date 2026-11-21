import { searchQuerySchema, searchResponseSchema } from '@cpgmae/contracts/search'
import type { Request, Response } from 'express'
import { parseInput } from '../../http/validation.js'
import type { SearchService } from './search.service.js'

export function createSearchController(service: SearchService) {
  return {
    search: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(searchQuerySchema, request.query)
      const result = await service.search(query)
      response.status(200).json(searchResponseSchema.parse(result))
    },
  }
}
