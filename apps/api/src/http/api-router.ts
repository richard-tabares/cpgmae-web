import { Router } from 'express'
import type { Container } from '../container.js'
import { createAuditRouter } from '../modules/audit/audit.routes.js'
import { createAuthRouter } from '../modules/auth/auth.routes.js'
import { createPermissionsRouter } from '../modules/roles/permissions.routes.js'
import { createRolesRouter } from '../modules/roles/roles.routes.js'
import { createUsersRouter } from '../modules/users/users.routes.js'
import { createHealthRouter } from '../modules/health/health.routes.js'
import { createAdminMediaRouter, createPublicMediaRouter } from '../modules/media/media.routes.js'
import { createAdminPagesRouter, createPublicPagesRouter } from '../modules/pages/pages.routes.js'
import { createAdminNewsRouter, createPublicNewsRouter } from '../modules/news/news.routes.js'
import { createAdminMenusRouter, createPublicMenusRouter } from '../modules/menus/menus.routes.js'
import {
  createAdminSettingsRouter,
  createPublicSettingsRouter,
} from '../modules/settings/settings.routes.js'
import {
  createAdminRedirectsRouter,
  createPublicRedirectsRouter,
} from '../modules/redirects/redirects.routes.js'
import {
  createAdminEventsRouter,
  createPublicEventsRouter,
} from '../modules/events/events.routes.js'
import { createAdminFaqsRouter, createPublicFaqsRouter } from '../modules/faqs/faqs.routes.js'
import {
  createAdminDirectoriesRouter,
  createPublicDirectoriesRouter,
} from '../modules/directories/directories.routes.js'
import {
  createAdminGalleriesRouter,
  createPublicGalleriesRouter,
} from '../modules/galleries/galleries.routes.js'
import {
  createAdminTransparencyRouter,
  createPublicTransparencyRouter,
} from '../modules/transparency/transparency.routes.js'
import {
  createAdminNormCommentsRouter,
  createAdminNormsRouter,
  createPublicNormCommentsRouter,
  createPublicNormsRouter,
} from '../modules/norms/norms.routes.js'
import {
  createAdminContractsRouter,
  createPublicContractsRouter,
} from '../modules/contracts/contracts.routes.js'
import { createAdminPlansRouter, createPublicPlansRouter } from '../modules/plans/plans.routes.js'
import {
  createAdminBudgetsRouter,
  createPublicBudgetsRouter,
} from '../modules/budgets/budgets.routes.js'
import {
  createAdminReportsRouter,
  createPublicReportsRouter,
} from '../modules/reports/reports.routes.js'
import {
  createAdminProjectsRouter,
  createPublicProjectsRouter,
} from '../modules/projects/projects.routes.js'
import {
  createAdminDatasetsRouter,
  createPublicDatasetsRouter,
} from '../modules/datasets/datasets.routes.js'
import { createPublicSearchRouter } from '../modules/search/search.routes.js'
import { createPublicSitemapRouter } from '../modules/sitemap/sitemap.routes.js'
import { createPublicPqrsdRouter } from '../modules/pqrsd/pqrsd-public.routes.js'
import { createAdminPqrsdRouter } from '../modules/pqrsd/pqrsd-admin.routes.js'
import { createSecurityRouter } from '../modules/security/security.routes.js'
import { createSecurityController } from '../modules/security/security.controller.js'
import { createOpenApiRouter } from '../modules/openapi/openapi.routes.js'
import { createOpenApiDocsRouter } from '../modules/openapi/openapi.docs.routes.js'

export function createApiRouter(container: Container): Router {
  const router = Router()
  router.use('/openapi.json', createOpenApiRouter())
  router.use('/docs', createOpenApiDocsRouter())
  router.use('/health', createHealthRouter(container.healthService, container.readinessService))
  router.use('/v1/auth', createAuthRouter(container.authContextService))
  router.use(
    '/v1/security',
    createSecurityRouter(
      createSecurityController({
        service: container.securityService,
        nodeEnv: container.env.NODE_ENV,
      }),
    ),
  )
  router.use('/v1/media', createPublicMediaRouter(container.mediaService))
  router.use('/v1/pages', createPublicPagesRouter(container.pagesService))
  router.use('/v1/news', createPublicNewsRouter(container.newsService))
  router.use('/v1/menus', createPublicMenusRouter(container.menusService))
  router.use('/v1/settings', createPublicSettingsRouter(container.settingsService))
  router.use('/v1/redirects', createPublicRedirectsRouter(container.redirectsService))
  router.use('/v1/events', createPublicEventsRouter(container.eventsService))
  router.use('/v1/faqs', createPublicFaqsRouter(container.faqsService))
  router.use('/v1/directories', createPublicDirectoriesRouter(container.directoriesService))
  router.use('/v1/galleries', createPublicGalleriesRouter(container.galleriesService))
  router.use('/v1/transparency', createPublicTransparencyRouter(container.transparencyService))
  router.use('/v1/norms', createPublicNormsRouter(container.normsService))
  router.use('/v1/norm-comments', createPublicNormCommentsRouter(container.normsService))
  router.use('/v1/contracts', createPublicContractsRouter(container.contractsService))
  router.use('/v1/plans', createPublicPlansRouter(container.plansService))
  router.use('/v1/budgets', createPublicBudgetsRouter(container.budgetsService))
  router.use('/v1/reports', createPublicReportsRouter(container.reportsService))
  router.use('/v1/projects', createPublicProjectsRouter(container.projectsService))
  router.use('/v1/datasets', createPublicDatasetsRouter(container.datasetsService))
  router.use('/v1/search', createPublicSearchRouter(container.searchService))
  router.use('/v1/sitemap', createPublicSitemapRouter(container.sitemapService))
  router.use('/v1/pqrsd', createPublicPqrsdRouter(container.pqrsdService))
  router.use(
    '/v1/admin/pqrsd',
    createAdminPqrsdRouter(container.authContextService, container.pqrsdAdminService),
  )
  router.use(
    '/v1/admin/media',
    createAdminMediaRouter(container.authContextService, container.mediaService),
  )
  router.use(
    '/v1/admin/pages',
    createAdminPagesRouter(container.authContextService, container.pagesService),
  )
  router.use(
    '/v1/admin/news',
    createAdminNewsRouter(container.authContextService, container.newsService),
  )
  router.use(
    '/v1/admin/menus',
    createAdminMenusRouter(container.authContextService, container.menusService),
  )
  router.use(
    '/v1/admin/settings',
    createAdminSettingsRouter(container.authContextService, container.settingsService),
  )
  router.use(
    '/v1/admin/redirects',
    createAdminRedirectsRouter(container.authContextService, container.redirectsService),
  )
  router.use(
    '/v1/admin/events',
    createAdminEventsRouter(container.authContextService, container.eventsService),
  )
  router.use(
    '/v1/admin/faqs',
    createAdminFaqsRouter(container.authContextService, container.faqsService),
  )
  router.use(
    '/v1/admin/directories',
    createAdminDirectoriesRouter(container.authContextService, container.directoriesService),
  )
  router.use(
    '/v1/admin/galleries',
    createAdminGalleriesRouter(container.authContextService, container.galleriesService),
  )
  router.use(
    '/v1/admin/transparency',
    createAdminTransparencyRouter(container.authContextService, container.transparencyService),
  )
  router.use(
    '/v1/admin/norms',
    createAdminNormsRouter(container.authContextService, container.normsService),
  )
  router.use(
    '/v1/admin/norm-comments',
    createAdminNormCommentsRouter(container.authContextService, container.normsService),
  )
  router.use(
    '/v1/admin/contracts',
    createAdminContractsRouter(container.authContextService, container.contractsService),
  )
  router.use(
    '/v1/admin/plans',
    createAdminPlansRouter(container.authContextService, container.plansService),
  )
  router.use(
    '/v1/admin/budgets',
    createAdminBudgetsRouter(container.authContextService, container.budgetsService),
  )
  router.use(
    '/v1/admin/reports',
    createAdminReportsRouter(container.authContextService, container.reportsService),
  )
  router.use(
    '/v1/admin/projects',
    createAdminProjectsRouter(container.authContextService, container.projectsService),
  )
  router.use(
    '/v1/admin/datasets',
    createAdminDatasetsRouter(container.authContextService, container.datasetsService),
  )
  router.use(
    '/v1/admin/users',
    createUsersRouter(container.authContextService, container.usersService),
  )
  router.use(
    '/v1/admin/roles',
    createRolesRouter(container.authContextService, container.rbacService),
  )
  router.use(
    '/v1/admin/permissions',
    createPermissionsRouter(container.authContextService, container.rbacService),
  )
  router.use(
    '/v1/admin/audit',
    createAuditRouter(container.authContextService, container.auditViewerService),
  )
  return router
}
