import {
  pageResponseSchema,
  pageListResponseSchema,
  newsResponseSchema,
  newsListResponseSchema,
  newsCategoryListResponseSchema,
  newsTagListResponseSchema,
  galleryResponseSchema,
  galleryListResponseSchema,
  eventResponseSchema,
  eventListResponseSchema,
  faqListResponseSchema,
  directoryEntryListResponseSchema,
  sitemapResponseSchema,
} from '@cpgmae/contracts/content'
import {
  publicNormCommentsResponseSchema,
  publicNormProjectListResponseSchema,
  normResponseSchema,
  normListResponseSchema,
  contractResponseSchema,
  contractListResponseSchema,
  planResponseSchema,
  planListResponseSchema,
  budgetResponseSchema,
  budgetListResponseSchema,
  reportResponseSchema,
  reportListResponseSchema,
  projectResponseSchema,
  projectListResponseSchema,
  datasetResponseSchema,
  datasetListResponseSchema,
  transparencyLandingItemsResponseSchema,
  transparencySectionResponseSchema,
} from '@cpgmae/contracts/mission'
import { publicMediaMetaResponseSchema } from '@cpgmae/contracts/media'
import { searchResponseSchema } from '@cpgmae/contracts/search'
import type { DirectoryEntry, Event } from '@cpgmae/contracts/content'
import type { z } from 'zod'
import { createServerApi } from './server'

export type Query = Record<string, string | number | boolean | undefined>

async function read<T>(
  tags: string[],
  path: string,
  schema: z.ZodType<T>,
  query?: Query,
): Promise<T | null> {
  const api = await createServerApi({ tags })
  return api.get(path, schema, query === undefined ? undefined : { query })
}

export async function getPage(slug: string) {
  const response = await read(['pages', `page:${slug}`], `/pages/${slug}`, pageResponseSchema)
  return response?.data ?? null
}

export async function getPages(query: Query = {}) {
  const response = await read(['pages'], '/pages', pageListResponseSchema, query)
  return response ?? { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } }
}

export async function getNewsList(query: Query = {}) {
  const response = await read(['news'], '/news', newsListResponseSchema, query)
  return response ?? { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } }
}

export async function getNews(slug: string) {
  const response = await read(['news', `news:${slug}`], `/news/${slug}`, newsResponseSchema)
  return response?.data ?? null
}

export async function getNewsCategories() {
  const response = await read(['news'], '/news/categories', newsCategoryListResponseSchema)
  return response?.data ?? []
}

export async function getNewsTags() {
  const response = await read(['news'], '/news/tags', newsTagListResponseSchema)
  return response?.data ?? []
}

export async function getGalleries(query: Query = {}) {
  const response = await read(['galleries'], '/galleries', galleryListResponseSchema, query)
  return response ?? { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } }
}

export async function getGallery(slug: string) {
  const response = await read(
    ['galleries', `gallery:${slug}`],
    `/galleries/${slug}`,
    galleryResponseSchema,
  )
  return response?.data ?? null
}

export async function getEvents(query: Query = {}) {
  const response = await read(['events'], '/events', eventListResponseSchema, query)
  return response ?? { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } }
}

const ALL_ITEMS_PAGE_SIZE = 100
const MAX_ALL_ITEMS_PAGES = 100

type PagedResponse<T> = {
  data: T[]
  meta: { page: number; pageSize: number; total: number; totalPages: number }
}

async function readAllPages<T>(
  tags: string[],
  path: string,
  schema: z.ZodType<PagedResponse<T>>,
): Promise<T[]> {
  const first = await read(tags, path, schema, { page: 1, pageSize: ALL_ITEMS_PAGE_SIZE })
  if (first === null) return []
  const items = [...first.data]
  const totalPages = Math.min(first.meta.totalPages, MAX_ALL_ITEMS_PAGES)
  for (let page = 2; page <= totalPages; page += 1) {
    const response = await read(tags, path, schema, { page, pageSize: ALL_ITEMS_PAGE_SIZE })
    if (response === null) break
    items.push(...response.data)
  }
  return items
}

const ALL_EVENTS_PAGE_SIZE = 100
const MAX_ALL_EVENTS_PAGES = 100

export async function getAllEvents(period: 'upcoming' | 'past'): Promise<Event[]> {
  const first = await getEvents({ period, page: 1, pageSize: ALL_EVENTS_PAGE_SIZE })
  const items = [...first.data]
  const totalPages = Math.min(first.meta.totalPages, MAX_ALL_EVENTS_PAGES)
  for (let page = 2; page <= totalPages; page += 1) {
    const response = await getEvents({ period, page, pageSize: ALL_EVENTS_PAGE_SIZE })
    items.push(...response.data)
  }
  return items
}

export async function getEvent(slug: string) {
  const response = await read(['events', `event:${slug}`], `/events/${slug}`, eventResponseSchema)
  return response?.data ?? null
}

export async function getFaqs(query: Query = {}) {
  const response = await read(['faqs'], '/faqs', faqListResponseSchema, query)
  return response ?? { data: [], meta: { page: 1, pageSize: 100, total: 0, totalPages: 0 } }
}

const ALL_DIRECTORY_PAGE_SIZE = 100
const MAX_DIRECTORY_PAGES = 100

export async function getAllDirectoryEntries(): Promise<DirectoryEntry[] | null> {
  try {
    const first = await read(['directories'], '/directories', directoryEntryListResponseSchema, {
      page: 1,
      pageSize: ALL_DIRECTORY_PAGE_SIZE,
    })
    if (first === null) return null

    const items = [...first.data]
    const totalPages = Math.min(first.meta.totalPages, MAX_DIRECTORY_PAGES)
    for (let page = 2; page <= totalPages; page += 1) {
      const response = await read(
        ['directories'],
        '/directories',
        directoryEntryListResponseSchema,
        { page, pageSize: ALL_DIRECTORY_PAGE_SIZE },
      )
      if (response === null) return null
      items.push(...response.data)
    }
    return items
  } catch {
    return null
  }
}

export async function getTransparency() {
  const response = await read(
    ['transparency'],
    '/transparency',
    transparencyLandingItemsResponseSchema,
  )
  return response?.data.sections ?? []
}

export async function getTransparencySection(code: string) {
  const response = await read(
    ['transparency', `transparency:${code}`],
    `/transparency/${code}`,
    transparencySectionResponseSchema,
  )
  return response?.data ?? null
}

export async function getNorms(query: Query = {}) {
  const response = await read(['norms'], '/norms', normListResponseSchema, query)
  return response ?? { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } }
}

export async function getNorm(slug: string) {
  const response = await read(['norms', `norm:${slug}`], `/norms/${slug}`, normResponseSchema)
  return response?.data ?? null
}

export async function getNormComments(slug: string) {
  const response = await read(
    ['norms', `norm:${slug}`],
    `/norms/${slug}/comments`,
    publicNormCommentsResponseSchema,
  )
  return response?.data ?? null
}

export async function getNormProjects(query: Query = {}) {
  const response = await read(
    ['norms'],
    '/norm-comments',
    publicNormProjectListResponseSchema,
    query,
  )
  return response ?? { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } }
}

export async function getContracts(query: Query = {}) {
  const response = await read(['contracts'], '/contracts', contractListResponseSchema, query)
  return response ?? { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } }
}

export async function getContract(slug: string) {
  const response = await read(
    ['contracts', `contract:${slug}`],
    `/contracts/${slug}`,
    contractResponseSchema,
  )
  return response?.data ?? null
}

export async function getPlans(query: Query = {}) {
  const response = await read(['plans'], '/plans', planListResponseSchema, query)
  return response ?? { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } }
}

export async function getAllPlans() {
  return readAllPages(['plans'], '/plans', planListResponseSchema)
}

export async function getPlan(slug: string) {
  const response = await read(['plans', `plan:${slug}`], `/plans/${slug}`, planResponseSchema)
  return response?.data ?? null
}

export async function getBudgets(query: Query = {}) {
  const response = await read(['budgets'], '/budgets', budgetListResponseSchema, query)
  return response ?? { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } }
}

export async function getAllBudgets() {
  return readAllPages(['budgets'], '/budgets', budgetListResponseSchema)
}

export async function getBudget(year: number) {
  const response = await read(
    ['budgets', `budget:${year}`],
    `/budgets/${year}`,
    budgetResponseSchema,
  )
  return response?.data ?? null
}

export async function getReports(query: Query = {}) {
  const response = await read(['reports'], '/reports', reportListResponseSchema, query)
  return response ?? { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } }
}

export async function getAllReports() {
  return readAllPages(['reports'], '/reports', reportListResponseSchema)
}

export async function getReport(slug: string) {
  const response = await read(
    ['reports', `report:${slug}`],
    `/reports/${slug}`,
    reportResponseSchema,
  )
  return response?.data ?? null
}

export async function getProjects(query: Query = {}) {
  const response = await read(['projects'], '/projects', projectListResponseSchema, query)
  return response ?? { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } }
}

export async function getAllProjects() {
  return readAllPages(['projects'], '/projects', projectListResponseSchema)
}

export async function getProject(slug: string) {
  const response = await read(
    ['projects', `project:${slug}`],
    `/projects/${slug}`,
    projectResponseSchema,
  )
  return response?.data ?? null
}

export async function getDatasets(query: Query = {}) {
  const response = await read(['datasets'], '/datasets', datasetListResponseSchema, query)
  return response ?? { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } }
}

export async function getDataset(slug: string) {
  const response = await read(
    ['datasets', `dataset:${slug}`],
    `/datasets/${slug}`,
    datasetResponseSchema,
  )
  return response?.data ?? null
}

export async function searchContent(query: Query) {
  const response = await read(['search'], '/search', searchResponseSchema, query)
  return response
}

export async function getSitemap() {
  const response = await read(['sitemap'], '/sitemap', sitemapResponseSchema)
  return response?.data.urls ?? []
}

export async function getMediaMeta(id: string) {
  const response = await read(
    ['media', `media:${id}`],
    `/media/${id}/meta`,
    publicMediaMetaResponseSchema,
  )
  return response?.data ?? null
}
