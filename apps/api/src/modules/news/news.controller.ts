import {
  createNewsCategorySchema,
  createNewsSchema,
  createNewsTagSchema,
  newsCategoryListQuerySchema,
  newsCategoryListResponseSchema,
  newsCategoryResponseSchema,
  newsListQuerySchema,
  newsListResponseSchema,
  newsResponseSchema,
  newsTagListQuerySchema,
  newsTagListResponseSchema,
  newsTagResponseSchema,
  publicNewsListQuerySchema,
  updateNewsCategorySchema,
  updateNewsSchema,
  updateNewsTagSchema,
} from '@cpgmae/contracts/content'
import { paginationQuerySchema } from '@cpgmae/contracts/common'
import type { Request, Response } from 'express'
import { parseInput } from '../../http/validation.js'
import { requestActor } from '../../http/request-actor.js'
import type { NewsService } from './news.service.js'

export function createNewsController(service: NewsService) {
  return {
    listAdmin: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(newsListQuerySchema, request.query)
      const result = await service.listAdmin(query)
      response
        .status(200)
        .json(newsListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublic: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(publicNewsListQuerySchema, request.query)
      const result = await service.listPublic(query)
      response
        .status(200)
        .json(newsListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    get: async (request: Request, response: Response): Promise<void> => {
      const news = await service.getById(String(request.params.id))
      response.status(200).json(newsResponseSchema.parse({ data: news, meta: {} }))
    },
    getPublic: async (request: Request, response: Response): Promise<void> => {
      const news = await service.getBySlug(String(request.params.slug))
      response.status(200).json(newsResponseSchema.parse({ data: news, meta: {} }))
    },
    preview: async (request: Request, response: Response): Promise<void> => {
      const news = await service.preview(String(request.params.id))
      response.setHeader('Cache-Control', 'no-store')
      response.status(200).json(newsResponseSchema.parse({ data: news, meta: {} }))
    },
    create: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createNewsSchema, request.body)
      const news = await service.create(input, requestActor(request))
      response.status(201).json(newsResponseSchema.parse({ data: news, meta: {} }))
    },
    update: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateNewsSchema, request.body)
      const news = await service.update(String(request.params.id), input, requestActor(request))
      response.status(200).json(newsResponseSchema.parse({ data: news, meta: {} }))
    },
    delete: async (request: Request, response: Response): Promise<void> => {
      await service.delete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
    restore: async (request: Request, response: Response): Promise<void> => {
      const news = await service.restore(String(request.params.id), requestActor(request))
      response.status(200).json(newsResponseSchema.parse({ data: news, meta: {} }))
    },
    listCategories: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(newsCategoryListQuerySchema, request.query)
      const result = await service.listCategories(query)
      response
        .status(200)
        .json(newsCategoryListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublicCategories: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(paginationQuerySchema, request.query)
      const result = await service.listCategories(query)
      response
        .status(200)
        .json(newsCategoryListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    createCategory: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createNewsCategorySchema, request.body)
      const category = await service.createCategory(input)
      response.status(201).json(newsCategoryResponseSchema.parse({ data: category, meta: {} }))
    },
    updateCategory: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateNewsCategorySchema, request.body)
      const category = await service.updateCategory(String(request.params.id), input)
      response.status(200).json(newsCategoryResponseSchema.parse({ data: category, meta: {} }))
    },
    deleteCategory: async (request: Request, response: Response): Promise<void> => {
      await service.deleteCategory(String(request.params.id))
      response.status(204).send()
    },
    listTags: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(newsTagListQuerySchema, request.query)
      const result = await service.listTags(query)
      response
        .status(200)
        .json(newsTagListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    listPublicTags: async (request: Request, response: Response): Promise<void> => {
      const query = parseInput(paginationQuerySchema, request.query)
      const result = await service.listTags(query)
      response
        .status(200)
        .json(newsTagListResponseSchema.parse({ data: result.items, meta: result.meta }))
    },
    createTag: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(createNewsTagSchema, request.body)
      const tag = await service.createTag(input)
      response.status(201).json(newsTagResponseSchema.parse({ data: tag, meta: {} }))
    },
    updateTag: async (request: Request, response: Response): Promise<void> => {
      const input = parseInput(updateNewsTagSchema, request.body)
      const tag = await service.updateTag(String(request.params.id), input)
      response.status(200).json(newsTagResponseSchema.parse({ data: tag, meta: {} }))
    },
    deleteTag: async (request: Request, response: Response): Promise<void> => {
      await service.deleteTag(String(request.params.id))
      response.status(204).send()
    },
    rss: async (_request: Request, response: Response): Promise<void> => {
      const feed = await service.rss()
      response.setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
      response.setHeader('Cache-Control', 'public, max-age=300')
      response.status(200).send(feed)
    },
    permanentDelete: async (request: Request, response: Response): Promise<void> => {
      await service.permanentDelete(String(request.params.id), requestActor(request))
      response.status(204).send()
    },
  }
}
