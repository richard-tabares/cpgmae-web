import {
  publicSettingsResponseSchema,
  settingKeySchema,
  settingListResponseSchema,
  settingResponseSchema,
  updateSettingSchema,
} from '@cpgmae/contracts/content'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { SettingsService } from './settings.service.js'

export function createSettingsController(service: SettingsService) {
  return {
    list: async (_request: Request, response: Response): Promise<void> => {
      const result = await service.listAdmin()
      response
        .status(200)
        .json(settingListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    getPublic: async (_request: Request, response: Response): Promise<void> => {
      const settings = await service.getPublic()
      response.status(200).json(publicSettingsResponseSchema.parse({ data: settings, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const key = parseInput(settingKeySchema, request.params.key)
      const input = parseInput(updateSettingSchema, request.body)
      const setting = await service.update(key, input, requestActor(request))
      response.status(200).json(settingResponseSchema.parse({ data: setting, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      const key = parseInput(settingKeySchema, request.params.key)
      await service.delete(key)
      response.status(204).send()
    },
  }
}
