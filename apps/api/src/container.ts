import type { Logger } from 'pino'
import type { Env } from './config/env.js'
import { createEmailService } from './core/email/email-service.js'
import type { EmailService } from './core/email/email-service.js'
import type { Database } from './db/client.js'
import { createDatabase } from './db/client.js'
import { createPgBossQueue } from './jobs/queue.js'
import type { JobQueue } from './jobs/queue.js'
import { createLogger } from './lib/logger.js'
import { createAuditRepository } from './modules/audit/audit.repository.js'
import { createAuditViewerService } from './modules/audit/audit.service.js'
import type { AuditViewerService } from './modules/audit/audit.service.js'
import { createRbacRepository } from './modules/roles/rbac.repository.js'
import { createRbacService } from './modules/roles/roles.service.js'
import type { RbacService } from './modules/roles/roles.service.js'
import { createUsersRepository } from './modules/users/users.repository.js'
import { createUsersService } from './modules/users/users.service.js'
import type { UsersService } from './modules/users/users.service.js'
import { createAuth } from './modules/auth/auth.js'
import type { Auth } from './modules/auth/auth.js'
import { createAuthContextService } from './modules/auth/auth-context.js'
import type { AuthContextService } from './modules/auth/auth-context.js'
import { createAuditService } from './modules/auth/audit.js'
import { createPagesRepository } from './modules/pages/pages.repository.js'
import { createPagesService } from './modules/pages/pages.service.js'
import type { PagesService } from './modules/pages/pages.service.js'
import { createNewsRepository } from './modules/news/news.repository.js'
import { createNewsService } from './modules/news/news.service.js'
import type { NewsService } from './modules/news/news.service.js'
import { createMenusRepository } from './modules/menus/menus.repository.js'
import { createMenusService } from './modules/menus/menus.service.js'
import type { MenusService } from './modules/menus/menus.service.js'
import { createSettingsRepository } from './modules/settings/settings.repository.js'
import { createSettingsService } from './modules/settings/settings.service.js'
import type { SettingsService } from './modules/settings/settings.service.js'
import { createRedirectsRepository } from './modules/redirects/redirects.repository.js'
import { createRedirectsService } from './modules/redirects/redirects.service.js'
import type { RedirectsService } from './modules/redirects/redirects.service.js'
import { createEventsRepository } from './modules/events/events.repository.js'
import { createEventsService } from './modules/events/events.service.js'
import type { EventsService } from './modules/events/events.service.js'
import { createFaqsRepository } from './modules/faqs/faqs.repository.js'
import { createFaqsService } from './modules/faqs/faqs.service.js'
import type { FaqsService } from './modules/faqs/faqs.service.js'
import { createDirectoriesRepository } from './modules/directories/directories.repository.js'
import { createDirectoriesService } from './modules/directories/directories.service.js'
import type { DirectoriesService } from './modules/directories/directories.service.js'
import { createGalleriesRepository } from './modules/galleries/galleries.repository.js'
import { createGalleriesService } from './modules/galleries/galleries.service.js'
import type { GalleriesService } from './modules/galleries/galleries.service.js'
import { createTransparencyRepository } from './modules/transparency/transparency.repository.js'
import { createTransparencyService } from './modules/transparency/transparency.service.js'
import type { TransparencyService } from './modules/transparency/transparency.service.js'
import { createNormsRepository } from './modules/norms/norms.repository.js'
import { createNormsService } from './modules/norms/norms.service.js'
import type { NormsService } from './modules/norms/norms.service.js'
import { createContractsRepository } from './modules/contracts/contracts.repository.js'
import { createContractsService } from './modules/contracts/contracts.service.js'
import type { ContractsService } from './modules/contracts/contracts.service.js'
import { createPlansRepository } from './modules/plans/plans.repository.js'
import { createPlansService } from './modules/plans/plans.service.js'
import type { PlansService } from './modules/plans/plans.service.js'
import { createBudgetsRepository } from './modules/budgets/budgets.repository.js'
import { createBudgetsService } from './modules/budgets/budgets.service.js'
import type { BudgetsService } from './modules/budgets/budgets.service.js'
import { createReportsRepository } from './modules/reports/reports.repository.js'
import { createReportsService } from './modules/reports/reports.service.js'
import type { ReportsService } from './modules/reports/reports.service.js'
import { createProjectsRepository } from './modules/projects/projects.repository.js'
import { createProjectsService } from './modules/projects/projects.service.js'
import type { ProjectsService } from './modules/projects/projects.service.js'
import { createDatasetsRepository } from './modules/datasets/datasets.repository.js'
import { createDatasetsService } from './modules/datasets/datasets.service.js'
import type { DatasetsService } from './modules/datasets/datasets.service.js'
import { createPqrsdRepository } from './modules/pqrsd/pqrsd.repository.js'
import { createPqrsdService } from './modules/pqrsd/pqrsd-public.service.js'
import type { PqrsdService } from './modules/pqrsd/pqrsd-public.service.js'
import { createPqrsdAdminService } from './modules/pqrsd/pqrsd-admin.service.js'
import type { PqrsdAdminService } from './modules/pqrsd/pqrsd-admin.service.js'
import { createSearchRepository } from './modules/search/search.repository.js'
import { createSearchService } from './modules/search/search.service.js'
import type { SearchService } from './modules/search/search.service.js'
import { createSitemapRepository } from './modules/sitemap/sitemap.repository.js'
import { createSitemapService } from './modules/sitemap/sitemap.service.js'
import type { SitemapService } from './modules/sitemap/sitemap.service.js'
import { createMediaRepository } from './modules/media/media.repository.js'
import { createMediaService } from './modules/media/media.service.js'
import type { MediaService } from './modules/media/media.service.js'
import { createSecurityService } from './modules/security/security.service.js'
import type { SecurityService } from './modules/security/security.service.js'
import { createCsrfService } from './http/security/csrf.js'
import type { CsrfService } from './http/security/csrf.js'
import { createHealthService } from './modules/health/health.service.js'
import type { HealthService } from './modules/health/health.service.js'
import { createReadinessService } from './modules/health/readiness.service.js'
import type { ReadinessService } from './modules/health/readiness.service.js'
import { resolveUploadDir } from './storage/upload-dir.js'

export type Container = {
  env: Env
  logger: Logger
  database: Database
  uploadDir: string
  emailService: EmailService
  jobQueue: JobQueue
  mediaService: MediaService
  pagesService: PagesService
  newsService: NewsService
  menusService: MenusService
  settingsService: SettingsService
  redirectsService: RedirectsService
  eventsService: EventsService
  faqsService: FaqsService
  directoriesService: DirectoriesService
  galleriesService: GalleriesService
  transparencyService: TransparencyService
  normsService: NormsService
  contractsService: ContractsService
  plansService: PlansService
  budgetsService: BudgetsService
  reportsService: ReportsService
  projectsService: ProjectsService
  datasetsService: DatasetsService
  searchService: SearchService
  sitemapService: SitemapService
  pqrsdService: PqrsdService
  pqrsdAdminService: PqrsdAdminService
  csrfService: CsrfService
  securityService: SecurityService
  usersService: UsersService
  rbacService: RbacService
  auditViewerService: AuditViewerService
  auth: Auth
  authContextService: AuthContextService
  healthService: HealthService
  readinessService: ReadinessService
  close: () => Promise<void>
}

export type ContainerDependencies = {
  database?: Database
  emailService?: EmailService
  jobQueue?: JobQueue
  auth?: Auth
  authContextService?: AuthContextService
  mediaService?: MediaService
  pagesService?: PagesService
  newsService?: NewsService
  menusService?: MenusService
  settingsService?: SettingsService
  redirectsService?: RedirectsService
  eventsService?: EventsService
  faqsService?: FaqsService
  directoriesService?: DirectoriesService
  galleriesService?: GalleriesService
  transparencyService?: TransparencyService
  normsService?: NormsService
  contractsService?: ContractsService
  plansService?: PlansService
  budgetsService?: BudgetsService
  reportsService?: ReportsService
  projectsService?: ProjectsService
  datasetsService?: DatasetsService
  searchService?: SearchService
  sitemapService?: SitemapService
  pqrsdService?: PqrsdService
  pqrsdAdminService?: PqrsdAdminService
  csrfService?: CsrfService
  securityService?: SecurityService
  usersService?: UsersService
  rbacService?: RbacService
  auditViewerService?: AuditViewerService
}

export function createContainer(env: Env, dependencies: ContainerDependencies = {}): Container {
  const logger = createLogger(env)
  const uploadDir = resolveUploadDir(env.UPLOAD_DIR)
  const database = dependencies.database ?? createDatabase(env.DATABASE_URL, { logger })
  const emailService =
    dependencies.emailService ?? createEmailService({ env, db: database.db, logger })
  const jobQueue = dependencies.jobQueue ?? createPgBossQueue({ env, logger })
  const auth = dependencies.auth ?? createAuth(env, database.db, logger, { emailQueue: jobQueue })
  const adminAuth = createAuth(env, database.db, logger, {
    allowSignUp: true,
    emailQueue: jobQueue,
  })
  const auditService = createAuditService({ db: database.db, logger })
  const mediaService =
    dependencies.mediaService ??
    createMediaService({
      repository: createMediaRepository(database.db),
      audit: auditService,
      uploadDir,
    })
  const pagesService =
    dependencies.pagesService ??
    createPagesService({
      repository: createPagesRepository(database.db),
      mediaService,
      audit: auditService,
      jobQueue,
    })
  const newsService =
    dependencies.newsService ??
    createNewsService({
      repository: createNewsRepository(database.db),
      mediaService,
      audit: auditService,
      jobQueue,
      siteUrl: env.APP_PUBLIC_URL,
    })
  const menusService =
    dependencies.menusService ??
    createMenusService({
      repository: createMenusRepository(database.db),
      audit: auditService,
    })
  const settingsService =
    dependencies.settingsService ??
    createSettingsService({
      repository: createSettingsRepository(database.db),
      audit: auditService,
    })
  const redirectsService =
    dependencies.redirectsService ??
    createRedirectsService({
      repository: createRedirectsRepository(database.db),
      audit: auditService,
    })
  const eventsService =
    dependencies.eventsService ??
    createEventsService({
      repository: createEventsRepository(database.db),
      mediaService,
      audit: auditService,
    })
  const faqsService =
    dependencies.faqsService ??
    createFaqsService({
      repository: createFaqsRepository(database.db),
      audit: auditService,
    })
  const directoriesService =
    dependencies.directoriesService ??
    createDirectoriesService({
      repository: createDirectoriesRepository(database.db),
      audit: auditService,
    })
  const galleriesService =
    dependencies.galleriesService ??
    createGalleriesService({
      repository: createGalleriesRepository(database.db),
      mediaService,
      audit: auditService,
    })
  const transparencyService =
    dependencies.transparencyService ??
    createTransparencyService({
      repository: createTransparencyRepository(database.db),
      audit: auditService,
    })
  const normsService =
    dependencies.normsService ??
    createNormsService({
      repository: createNormsRepository(database.db),
      mediaService,
      audit: auditService,
    })
  const contractsService =
    dependencies.contractsService ??
    createContractsService({
      repository: createContractsRepository(database.db),
      mediaService,
      audit: auditService,
    })
  const plansService =
    dependencies.plansService ??
    createPlansService({
      repository: createPlansRepository(database.db),
      mediaService,
      audit: auditService,
    })
  const budgetsService =
    dependencies.budgetsService ??
    createBudgetsService({
      repository: createBudgetsRepository(database.db),
      mediaService,
      audit: auditService,
    })
  const reportsService =
    dependencies.reportsService ??
    createReportsService({
      repository: createReportsRepository(database.db),
      mediaService,
      audit: auditService,
    })
  const projectsService =
    dependencies.projectsService ??
    createProjectsService({
      repository: createProjectsRepository(database.db),
      mediaService,
      audit: auditService,
    })
  const datasetsService =
    dependencies.datasetsService ??
    createDatasetsService({
      repository: createDatasetsRepository(database.db),
      mediaService,
      audit: auditService,
    })
  const searchService =
    dependencies.searchService ??
    createSearchService({ repository: createSearchRepository(database.db) })
  const sitemapService =
    dependencies.sitemapService ??
    createSitemapService({ repository: createSitemapRepository(database.db) })
  const pqrsdRepository = createPqrsdRepository(database.db)
  const pqrsdService =
    dependencies.pqrsdService ??
    createPqrsdService({
      repository: pqrsdRepository,
      jobQueue,
      logger,
      uploadDir,
      siteUrl: env.APP_PUBLIC_URL,
    })
  const pqrsdAdminService =
    dependencies.pqrsdAdminService ??
    createPqrsdAdminService({
      repository: pqrsdRepository,
      jobQueue,
      logger,
      audit: auditService,
      uploadDir,
      siteUrl: env.APP_PUBLIC_URL,
    })
  const csrfService =
    dependencies.csrfService ?? createCsrfService({ secret: env.BETTER_AUTH_SECRET })
  const securityService =
    dependencies.securityService ?? createSecurityService({ csrf: csrfService })
  const usersService =
    dependencies.usersService ??
    createUsersService({
      repository: createUsersRepository(database.db),
      audit: auditService,
      createAuthUser: async (input) => {
        const result = await adminAuth.api.signUpEmail({ body: input })
        return { id: result.user.id }
      },
      requestPasswordReset: async (email) => {
        await adminAuth.api.requestPasswordReset({
          body: {
            email,
            redirectTo: `${env.APP_PUBLIC_URL}/restablecer-contrasena`,
          },
        })
      },
    })
  const rbacService =
    dependencies.rbacService ??
    createRbacService({
      repository: createRbacRepository(database.db),
      audit: auditService,
    })
  const auditViewerService =
    dependencies.auditViewerService ??
    createAuditViewerService({ repository: createAuditRepository(database.db) })
  const authContextService =
    dependencies.authContextService ?? createAuthContextService({ auth, db: database.db })
  const healthService = createHealthService({
    version: env.APP_VERSION,
    startedAt: new Date(),
  })
  const readinessService = createReadinessService({
    version: env.APP_VERSION,
    database,
  })

  return {
    env,
    logger,
    database,
    uploadDir,
    emailService,
    jobQueue,
    mediaService,
    pagesService,
    newsService,
    menusService,
    settingsService,
    redirectsService,
    eventsService,
    faqsService,
    directoriesService,
    galleriesService,
    transparencyService,
    normsService,
    contractsService,
    plansService,
    budgetsService,
    reportsService,
    projectsService,
    datasetsService,
    searchService,
    sitemapService,
    pqrsdService,
    pqrsdAdminService,
    csrfService,
    securityService,
    usersService,
    rbacService,
    auditViewerService,
    auth,
    authContextService,
    healthService,
    readinessService,
    close: async () => {
      await jobQueue.close()
      await database.close()
    },
  }
}
