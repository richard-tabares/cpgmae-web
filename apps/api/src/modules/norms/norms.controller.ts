import {
  createNormProjectSchema,
  createNormSchema,
  createPublicNormCommentSchema,
  moderateNormCommentSchema,
  normCommentListQuerySchema,
  normCommentListResponseSchema,
  normCommentResponseSchema,
  normListQuerySchema,
  normListResponseSchema,
  normResponseSchema,
  publicNormCommentResponseSchema,
  publicNormCommentsResponseSchema,
  publicNormListQuerySchema,
  publicNormProjectListQuerySchema,
  publicNormProjectListResponseSchema,
  updateNormSchema,
} from '@cpgmae/contracts/mission'
import type { Request, Response } from 'express'
import { requestActor } from '../../http/request-actor.js'
import { parseInput } from '../../http/validation.js'
import type { NormsService } from './norms.service.js'

export function createNormsController(service: NormsService) {
  return {
    listAdmin: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(normListQuerySchema, request.query)
      const result = await service.listAdmin(query)
      response
        .status(200)
        .json(normListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublic: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicNormListQuerySchema, request.query)
      const result = await service.listPublic(query)
      response
        .status(200)
        .json(normListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const norm = await service.getById(String(request.params.id))
      response.status(200).json(normResponseSchema.parse({ data: norm, meta: {} }))
    },
    getPublic: async (request: Request, response: Response): Promise<void> => {
      const norm = await service.getBySlug(String(request.params.slug))
      response.status(200).json(normResponseSchema.parse({ data: norm, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createNormSchema, request.body)
      const norm = await service.create(input, requestActor(request))
      response.status(201).json(normResponseSchema.parse({ data: norm, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateNormSchema, request.body)
      const norm = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(normResponseSchema.parse({ data: norm, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const norm = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(normResponseSchema.parse({ data: norm, meta: {} }))
    },
    listComments: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(normCommentListQuerySchema, request.query)
      const result = await service.listComments(query)
      response
        .status(200)
        .json(normCommentListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    createProject: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createNormProjectSchema, request.body)
      const comment = await service.createProject(input, requestActor(request))
      response.status(201).json(normCommentResponseSchema.parse({ data: comment, meta: {} }))
    },
    moderate: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(moderateNormCommentSchema, request.body)
      const comment = await service.moderate(
        String(request.params.id),
        input,
        requestActor(request),
      )
      response.status(200).json(normCommentResponseSchema.parse({ data: comment, meta: {} }))
    },
    publicComments: async (request: Request, response: Response): Promise<void> => {
      const comments = await service.publicComments(String(request.params.slug))
      response
        .status(200)
        .json(publicNormCommentsResponseSchema.parse({ data: comments, meta: {} }))
    },
    createPublicComment: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createPublicNormCommentSchema, request.body)
      const comment = await service.createPublicComment(input)
      response.status(201).json(publicNormCommentResponseSchema.parse({ data: comment, meta: {} }))
    },
    listPublicProjects: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicNormProjectListQuerySchema, request.query)
      const result = await service.publicProjects(query)
      response
        .status(200)
        .json(publicNormProjectListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    permanentDelete: async (request: Request, response: Response): Promise<void> => {
      await service.permanentDelete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
