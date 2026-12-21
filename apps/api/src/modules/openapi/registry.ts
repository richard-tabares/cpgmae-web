import { z } from 'zod'
import type { ZodOpenApiOperationObject, ZodOpenApiPathsObject } from 'zod-openapi'
import * as auditContracts from '@cpgmae/contracts/audit'
import * as authContracts from '@cpgmae/contracts/auth'
import * as commonContracts from '@cpgmae/contracts/common'
import * as contentContracts from '@cpgmae/contracts/content'
import * as mediaContracts from '@cpgmae/contracts/media'
import * as missionContracts from '@cpgmae/contracts/mission'
import * as pqrsdContracts from '@cpgmae/contracts/pqrsd'
import * as rbacContracts from '@cpgmae/contracts/rbac'
import * as searchContracts from '@cpgmae/contracts/search'
import * as securityContracts from '@cpgmae/contracts/security'
import * as usersContracts from '@cpgmae/contracts/users'

export const contracts = {
  ...auditContracts,
  ...authContracts,
  ...commonContracts,
  ...contentContracts,
  ...mediaContracts,
  ...missionContracts,
  ...pqrsdContracts,
  ...rbacContracts,
  ...searchContracts,
  ...securityContracts,
  ...usersContracts,
}

const binaryFileSchema = z.string().meta({ format: 'binary' })
const warningMetaSchema = z.object({ warnings: z.array(z.string()) })
const mediaUploadBodySchema = contracts.mediaUploadFieldsSchema.extend({ file: binaryFileSchema })
const pqrsdMultipartBodySchema = z.intersection(
  contracts.pqrsdSubmissionSchema,
  z.object({ attachments: z.array(binaryFileSchema).max(3).optional() }),
)
const galleryItemResponseSchema = contracts.createItemEnvelopeSchema(contracts.galleryItemSchema)
const mediaUploadResponseSchema = contracts.createEnvelopeSchema(
  contracts.mediaSchema,
  warningMetaSchema,
)
const resetPasswordResponseSchema = contracts.createItemEnvelopeSchema(
  z.object({ requested: z.literal(true) }),
)
const openApiDocumentResponseSchema = z.record(z.string(), z.unknown())
const successResponseSchema = z.object({ success: z.literal(true) })
const betterAuthSessionSchema = z.unknown()
const betterAuthListSchema = z.array(z.unknown())
const betterAuthTwoFactorEnableSchema = z.object({
  totpURI: z.string(),
  backupCodes: z.array(z.string()),
})
const emailPasswordSignInSchema = z
  .object({
    email: z.email(),
    password: z.string().min(1).max(128),
    rememberMe: z.boolean().optional(),
  })
  .strict()
const emailPasswordSignUpSchema = emailPasswordSignInSchema
  .extend({ name: z.string().min(1).max(200) })
  .strict()

function isJsonSchemaCompatible(value: unknown): value is z.ZodType {
  if (!(value instanceof z.ZodType)) return false
  try {
    z.toJSONSchema(value, { io: 'output' })
    return true
  } catch {
    return false
  }
}

const registeredSchemas = new Set<z.ZodType>()
export const schemaComponents = Object.fromEntries(
  (Object.entries(contracts) as Array<[string, unknown]>)
    .filter(([name, value]) => name.endsWith('Schema') && isJsonSchemaCompatible(value))
    .sort(([left], [right]) => left.localeCompare(right))
    .filter(([, value]) => {
      const schema = value as z.ZodType
      if (registeredSchemas.has(schema)) return false
      registeredSchemas.add(schema)
      return true
    }),
) as Record<string, z.ZodType>

export const errorStatuses = [
  '400',
  '401',
  '403',
  '404',
  '409',
  '413',
  '429',
  '500',
  '503',
] as const

export const securitySchemes = {
  cookieAuth: {
    type: 'apiKey',
    in: 'cookie',
    name: 'cpgmae.session_token',
    description: 'Cookie de sesión emitida por Better Auth.',
  },
  csrfToken: {
    type: 'apiKey',
    in: 'header',
    name: 'x-csrf-token',
    description: 'Token CSRF emitido por GET /api/v1/security/csrf.',
  },
} as const

export const tags = [
  { name: 'Salud', description: 'Disponibilidad y preparación de la API.' },
  { name: 'OpenAPI', description: 'Documento de contrato de la API.' },
  { name: 'Autenticación', description: 'Sesión, MFA y cuenta administrada por Better Auth.' },
  { name: 'Seguridad', description: 'Tokens CSRF y controles de borde.' },
  { name: 'Medios', description: 'Imágenes, documentos y miniaturas.' },
  { name: 'Páginas', description: 'Páginas públicas y administración.' },
  { name: 'Noticias', description: 'Noticias, categorías, etiquetas y RSS.' },
  { name: 'Menús', description: 'Menús de navegación jerárquicos.' },
  { name: 'Configuración', description: 'Configuración pública y privada.' },
  { name: 'Redirecciones', description: 'Redirecciones 301, 302 y 308.' },
  { name: 'Eventos', description: 'Agenda institucional.' },
  { name: 'FAQ', description: 'Preguntas frecuentes.' },
  { name: 'Directorio institucional', description: 'Registros de contacto del directorio institucional.' },
  { name: 'Galerías', description: 'Galerías y elementos multimedia.' },
  { name: 'Transparencia', description: 'Secciones e ítems de transparencia.' },
  { name: 'Normatividad', description: 'Normas y comentarios normativos.' },
  { name: 'Contratación', description: 'Contratos y documentos contractuales.' },
  { name: 'Planes', description: 'Planes institucionales.' },
  { name: 'Presupuestos', description: 'Presupuestos y rubros.' },
  { name: 'Informes', description: 'Informes de gestión y rendición de cuentas.' },
  { name: 'Proyectos', description: 'Proyectos de inversión.' },
  { name: 'Datos abiertos', description: 'Datasets y recursos.' },
  { name: 'Búsqueda', description: 'Búsqueda pública con facetas.' },
  { name: 'PQRSD', description: 'Radicación, consulta y gestión de PQRSD.' },
  { name: 'Usuarios', description: 'Usuarios administrativos.' },
  { name: 'RBAC', description: 'Roles y permisos.' },
  { name: 'Auditoría', description: 'Consulta inmutable de eventos.' },
] as const

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete'
type SecurityMode = 'public' | 'publicMutation' | 'admin' | 'adminMutation' | 'cookie'
type ResponseSpec = {
  status: number
  schema?: z.ZodType
  contentType?: string
  description?: string
}
type OperationSpec = {
  method: Method
  path: string
  tag: string
  summary: string
  query?: z.ZodType
  body?: z.ZodType
  bodyContentType?: string
  responses: ResponseSpec[]
  mode?: SecurityMode
}

const ok = (schema: z.ZodType): ResponseSpec => ({ status: 200, schema })
const created = (schema: z.ZodType): ResponseSpec => ({ status: 201, schema })
const accepted = (schema: z.ZodType): ResponseSpec => ({ status: 202, schema })
const noContent = (): ResponseSpec => ({ status: 204, description: 'Sin contenido.' })
const file = (contentType: string): ResponseSpec => ({
  status: 200,
  contentType,
  schema: z.string(),
})

function defaultMode(path: string, method: Method): SecurityMode {
  if (path.startsWith('/api/v1/admin')) {
    return method === 'get' ? 'admin' : 'adminMutation'
  }
  if (path === '/api/v1/auth/me') return 'admin'
  if (path.startsWith('/api/v1')) {
    return method === 'get' ? 'public' : 'publicMutation'
  }
  return 'public'
}

function securityFor(mode: SecurityMode): Array<Record<string, string[]>> {
  if (mode === 'public') return []
  if (mode === 'publicMutation') return [{ csrfToken: [] }]
  if (mode === 'admin') return [{ cookieAuth: [] }]
  if (mode === 'cookie') return [{ cookieAuth: [] }]
  return [{ cookieAuth: [], csrfToken: [] }]
}

const pathParamSchemas: Record<string, z.ZodType> = {
  id: contracts.uuidSchema,
  sectionId: contracts.uuidSchema,
  itemId: contracts.uuidSchema,
  attachmentId: contracts.uuidSchema,
  resourceId: contracts.uuidSchema,
  documentId: contracts.uuidSchema,
  slug: z.string().min(1),
  key: contracts.settingKeySchema,
  location: contracts.menuLocationSchema,
  code: z.string().min(1),
  radicado: z.string().min(1),
  year: z.coerce.number().int().min(1900).max(2100),
  size: contracts.thumbnailSizeSchema,
  version: z.coerce.number().int().min(1),
  token: z.string().min(1),
}

function pathParams(path: string): z.ZodObject<Record<string, z.ZodType>> | undefined {
  const names = [...path.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].flatMap((match) =>
    match[1] === undefined ? [] : [match[1]],
  )
  if (names.length === 0) return undefined
  return z.object(
    Object.fromEntries(
      names.map((name) => {
        const schema = pathParamSchemas[name]
        if (schema === undefined) throw new Error(`Parámetro OpenAPI no registrado: ${name}`)
        return [name, schema]
      }),
    ),
  )
}

function toOperation(spec: OperationSpec): ZodOpenApiOperationObject {
  const mode = spec.mode ?? defaultMode(spec.path, spec.method)
  const params = pathParams(spec.path)
  const hasRequestParams = params !== undefined || spec.query !== undefined
  const responses: Record<string, unknown> = {}

  for (const response of spec.responses) {
    responses[String(response.status)] = {
      description: response.description ?? defaultResponseDescription(response.status),
      ...(response.schema === undefined
        ? {}
        : {
            content: {
              [response.contentType ?? 'application/json']: { schema: response.schema },
            },
          }),
    }
  }

  for (const status of errorStatuses) {
    responses[status] = { $ref: '#/components/responses/ErrorResponse' }
  }

  return {
    operationId: `${spec.method}_${spec.path.replaceAll(/[^a-zA-Z0-9]+/g, '_')}`,
    summary: spec.summary,
    tags: [spec.tag],
    security: securityFor(mode),
    ...(hasRequestParams
      ? {
          requestParams: {
            ...(params === undefined ? {} : { path: params }),
            ...(spec.query === undefined ? {} : { query: spec.query }),
          },
        }
      : {}),
    ...(spec.body === undefined
      ? {}
      : {
          requestBody: {
            required: true,
            content: {
              [spec.bodyContentType ?? 'application/json']: { schema: spec.body },
            },
          },
        }),
    responses,
  } as ZodOpenApiOperationObject
}

function defaultResponseDescription(status: number): string {
  if (status === 200) return 'Operación exitosa.'
  if (status === 201) return 'Recurso creado.'
  if (status === 202) return 'Solicitud aceptada.'
  return 'Respuesta.'
}

function adminCrud({
  base,
  tag,
  listQuery,
  listResponse,
  itemResponse,
  createBody,
  updateBody,
  restore = true,
  preview = false,
  permanent = true,
}: {
  base: string
  tag: string
  listQuery?: z.ZodType
  listResponse: z.ZodType
  itemResponse: z.ZodType
  createBody: z.ZodType
  updateBody: z.ZodType
  restore?: boolean
  preview?: boolean
  permanent?: boolean
}): OperationSpec[] {
  const operations: OperationSpec[] = [
    {
      method: 'get',
      path: base,
      tag,
      summary: `Lista ${tag}.`,
      query: listQuery,
      responses: [ok(listResponse)],
    },
    {
      method: 'post',
      path: base,
      tag,
      summary: `Crea ${tag}.`,
      body: createBody,
      responses: [created(itemResponse)],
    },
    {
      method: 'get',
      path: `${base}/{id}`,
      tag,
      summary: `Obtiene ${tag}.`,
      responses: [ok(itemResponse)],
    },
    {
      method: 'patch',
      path: `${base}/{id}`,
      tag,
      summary: `Actualiza ${tag}.`,
      body: updateBody,
      responses: [ok(itemResponse)],
    },
    {
      method: 'delete',
      path: `${base}/{id}`,
      tag,
      summary: `Elimina ${tag}.`,
      responses: [noContent()],
    },
  ]
  if (permanent) {
    operations.push({
      method: 'delete',
      path: `${base}/{id}/permanent`,
      tag,
      summary: `Elimina definitivamente ${tag} retirados.`,
      responses: [noContent()],
    })
  }
  if (preview) {
    operations.push({
      method: 'get',
      path: `${base}/{id}/preview`,
      tag,
      summary: `Previsualiza ${tag}.`,
      responses: [ok(itemResponse)],
    })
  }
  if (restore) {
    operations.push({
      method: 'post',
      path: `${base}/{id}/restore`,
      tag,
      summary: `Restaura ${tag}.`,
      responses: [ok(itemResponse)],
    })
  }
  return operations
}

function publicCollection({
  base,
  tag,
  listQuery,
  listResponse,
  detailResponse,
  detailParam = 'slug',
}: {
  base: string
  tag: string
  listQuery?: z.ZodType
  listResponse: z.ZodType
  detailResponse: z.ZodType
  detailParam?: string
}): OperationSpec[] {
  return [
    {
      method: 'get',
      path: base,
      tag,
      summary: `Lista ${tag} publicados.`,
      query: listQuery,
      responses: [ok(listResponse)],
    },
    {
      method: 'get',
      path: `${base}/{${detailParam}}`,
      tag,
      summary: `Obtiene ${tag} publicado.`,
      responses: [ok(detailResponse)],
    },
  ]
}

function betterAuthOperations(): OperationSpec[] {
  const tag = 'Autenticación'
  const cookie = 'cookie' as const
  return [
    {
      method: 'get',
      path: '/api/auth/ok',
      tag,
      summary: 'Comprueba el servicio de autenticación.',
      responses: [ok(z.object({ ok: z.literal(true) }))],
    },
    {
      method: 'get',
      path: '/api/auth/error',
      tag,
      summary: 'Muestra un error de autenticación.',
      responses: [{ status: 200, schema: contracts.errorResponseSchema }],
    },
    {
      method: 'post',
      path: '/api/auth/sign-up/email',
      tag,
      summary: 'Registra un usuario cuando el registro está habilitado.',
      body: emailPasswordSignUpSchema,
      responses: [
        { status: 200, schema: betterAuthSessionSchema },
        created(betterAuthSessionSchema),
      ],
    },
    {
      method: 'post',
      path: '/api/auth/sign-in/email',
      tag,
      summary: 'Inicia sesión con correo y contraseña.',
      body: emailPasswordSignInSchema,
      responses: [ok(betterAuthSessionSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/sign-out',
      tag,
      summary: 'Cierra la sesión actual.',
      mode: cookie,
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'get',
      path: '/api/auth/get-session',
      tag,
      summary: 'Obtiene la sesión actual.',
      mode: cookie,
      responses: [ok(betterAuthSessionSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/update-session',
      tag,
      summary: 'Actualiza la sesión actual.',
      body: z.record(z.string(), z.unknown()),
      mode: cookie,
      responses: [ok(betterAuthSessionSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/update-user',
      tag,
      summary: 'Actualiza el perfil del usuario.',
      body: z.record(z.string(), z.unknown()),
      mode: cookie,
      responses: [ok(betterAuthSessionSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/change-email',
      tag,
      summary: 'Solicita el cambio de correo.',
      body: z.object({ newEmail: z.email(), callbackURL: z.url().optional() }),
      mode: cookie,
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/change-password',
      tag,
      summary: 'Cambia la contraseña.',
      body: z.object({
        currentPassword: z.string(),
        newPassword: z.string().min(12).max(128),
        revokeOtherSessions: z.boolean().optional(),
      }),
      mode: cookie,
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/set-password',
      tag,
      summary: 'Establece una contraseña.',
      body: z.object({ newPassword: z.string().min(12).max(128) }),
      mode: cookie,
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/delete-user',
      tag,
      summary: 'Elimina la cuenta autenticada.',
      body: z.object({ password: z.string(), callbackURL: z.url().optional() }),
      mode: cookie,
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/request-password-reset',
      tag,
      summary: 'Solicita el restablecimiento de contraseña.',
      body: z.object({ email: z.email(), redirectTo: z.url().optional() }),
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/reset-password',
      tag,
      summary: 'Restablece la contraseña con un token.',
      body: z.object({ newPassword: z.string().min(12).max(128), token: z.string().optional() }),
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/reset-password/{token}',
      tag,
      summary: 'Restablece la contraseña con token en la ruta.',
      body: z.object({ newPassword: z.string().min(12).max(128) }),
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'get',
      path: '/api/auth/verify-email',
      tag,
      summary: 'Verifica el correo con un token.',
      query: z.object({ token: z.string().min(1), callbackURL: z.url().optional() }),
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/send-verification-email',
      tag,
      summary: 'Reenvía la verificación de correo.',
      body: z.object({ email: z.email(), callbackURL: z.url().optional() }),
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/verify-password',
      tag,
      summary: 'Verifica la contraseña actual.',
      body: z.object({ password: z.string() }),
      mode: cookie,
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'get',
      path: '/api/auth/list-sessions',
      tag,
      summary: 'Lista las sesiones activas.',
      mode: cookie,
      responses: [{ status: 200, schema: betterAuthListSchema }],
    },
    {
      method: 'post',
      path: '/api/auth/revoke-session',
      tag,
      summary: 'Revoca una sesión.',
      body: z.object({ token: z.string().min(1) }),
      mode: cookie,
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/revoke-sessions',
      tag,
      summary: 'Revoca todas las sesiones.',
      mode: cookie,
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/revoke-other-sessions',
      tag,
      summary: 'Revoca las demás sesiones.',
      mode: cookie,
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'get',
      path: '/api/auth/list-accounts',
      tag,
      summary: 'Lista las cuentas vinculadas.',
      mode: cookie,
      responses: [{ status: 200, schema: betterAuthListSchema }],
    },
    {
      method: 'post',
      path: '/api/auth/link-social',
      tag,
      summary: 'Vincula una cuenta social.',
      body: z.object({ provider: z.string().min(1), callbackURL: z.url().optional() }),
      mode: cookie,
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/unlink-account',
      tag,
      summary: 'Desvincula una cuenta.',
      body: z.object({ providerId: z.string().min(1) }),
      mode: cookie,
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/refresh-token',
      tag,
      summary: 'Renueva el token de acceso.',
      body: z.object({ providerId: z.string().optional() }),
      mode: cookie,
      responses: [ok(betterAuthSessionSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/get-access-token',
      tag,
      summary: 'Obtiene un token de acceso.',
      body: z.object({ providerId: z.string().min(1) }),
      mode: cookie,
      responses: [ok(betterAuthSessionSchema)],
    },
    {
      method: 'get',
      path: '/api/auth/account-info',
      tag,
      summary: 'Obtiene información de la cuenta.',
      mode: cookie,
      responses: [ok(betterAuthSessionSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/two-factor/enable',
      tag,
      summary: 'Habilita MFA TOTP.',
      body: z.object({ password: z.string() }),
      mode: cookie,
      responses: [ok(betterAuthTwoFactorEnableSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/two-factor/disable',
      tag,
      summary: 'Deshabilita MFA.',
      body: z.object({ password: z.string() }),
      mode: cookie,
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/two-factor/get-totp-uri',
      tag,
      summary: 'Obtiene el URI TOTP.',
      body: z.object({ password: z.string() }),
      mode: cookie,
      responses: [ok(z.object({ totpURI: z.string() }))],
    },
    {
      method: 'post',
      path: '/api/auth/two-factor/verify-totp',
      tag,
      summary: 'Verifica un código TOTP.',
      body: z.object({ code: z.string().min(6) }),
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/two-factor/verify-otp',
      tag,
      summary: 'Verifica un código OTP.',
      body: z.object({ code: z.string().min(6) }),
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/two-factor/send-otp',
      tag,
      summary: 'Envía un código OTP.',
      body: z.object({ code: z.string().optional() }),
      responses: [ok(successResponseSchema)],
    },
    {
      method: 'post',
      path: '/api/auth/two-factor/generate-backup-codes',
      tag,
      summary: 'Genera códigos de respaldo.',
      body: z.object({ password: z.string() }),
      mode: cookie,
      responses: [ok(z.object({ backupCodes: z.array(z.string()) }))],
    },
    {
      method: 'post',
      path: '/api/auth/two-factor/verify-backup-code',
      tag,
      summary: 'Verifica un código de respaldo.',
      body: z.object({ code: z.string().min(1) }),
      responses: [ok(successResponseSchema)],
    },
  ]
}

const standardAdminResources: OperationSpec[] = [
  ...adminCrud({
    base: '/api/v1/admin/pages',
    tag: 'Páginas',
    listQuery: contracts.pageListQuerySchema,
    listResponse: contracts.pageListResponseSchema,
    itemResponse: contracts.pageResponseSchema,
    createBody: contracts.createPageSchema,
    updateBody: contracts.updatePageSchema,
    preview: true,
  }),
  ...adminCrud({
    base: '/api/v1/admin/news',
    tag: 'Noticias',
    listQuery: contracts.newsListQuerySchema,
    listResponse: contracts.newsListResponseSchema,
    itemResponse: contracts.newsResponseSchema,
    createBody: contracts.createNewsSchema,
    updateBody: contracts.updateNewsSchema,
    preview: true,
  }),
  ...adminCrud({
    base: '/api/v1/admin/menus',
    tag: 'Menús',
    listQuery: contracts.menuListQuerySchema,
    listResponse: contracts.menuListResponseSchema,
    itemResponse: contracts.menuResponseSchema,
    createBody: contracts.createMenuSchema,
    updateBody: contracts.updateMenuSchema,
    restore: false,
  }),
  ...adminCrud({
    base: '/api/v1/admin/redirects',
    tag: 'Redirecciones',
    listQuery: contracts.redirectListQuerySchema,
    listResponse: contracts.redirectListResponseSchema,
    itemResponse: contracts.redirectResponseSchema,
    createBody: contracts.createRedirectSchema,
    updateBody: contracts.updateRedirectSchema,
    restore: false,
  }),
  ...adminCrud({
    base: '/api/v1/admin/events',
    tag: 'Eventos',
    listQuery: contracts.eventListQuerySchema,
    listResponse: contracts.eventListResponseSchema,
    itemResponse: contracts.eventResponseSchema,
    createBody: contracts.createEventSchema,
    updateBody: contracts.updateEventSchema,
  }),
  ...adminCrud({
    base: '/api/v1/admin/faqs',
    tag: 'FAQ',
    listQuery: contracts.faqListQuerySchema,
    listResponse: contracts.faqListResponseSchema,
    itemResponse: contracts.faqResponseSchema,
    createBody: contracts.createFaqSchema,
    updateBody: contracts.updateFaqSchema,
    restore: false,
  }),
  ...adminCrud({
    base: '/api/v1/admin/directories',
    tag: 'Directorio institucional',
    listQuery: contracts.directoryEntryListQuerySchema,
    listResponse: contracts.directoryEntryListResponseSchema,
    itemResponse: contracts.directoryEntryResponseSchema,
    createBody: contracts.createDirectoryEntrySchema,
    updateBody: contracts.updateDirectoryEntrySchema,
    permanent: false,
  }),
  {
    method: 'put',
    path: '/api/v1/admin/directories/order',
    tag: 'Directorio institucional',
    summary: 'Reordena registros del directorio institucional.',
    body: contracts.reorderDirectoryEntriesSchema,
    responses: [noContent()],
  },
  ...adminCrud({
    base: '/api/v1/admin/galleries',
    tag: 'Galerías',
    listQuery: contracts.galleryListQuerySchema,
    listResponse: contracts.galleryListResponseSchema,
    itemResponse: contracts.galleryResponseSchema,
    createBody: contracts.createGallerySchema,
    updateBody: contracts.updateGallerySchema,
  }),
  ...adminCrud({
    base: '/api/v1/admin/norms',
    tag: 'Normatividad',
    listQuery: contracts.normListQuerySchema,
    listResponse: contracts.normListResponseSchema,
    itemResponse: contracts.normResponseSchema,
    createBody: contracts.createNormSchema,
    updateBody: contracts.updateNormSchema,
  }),
  ...adminCrud({
    base: '/api/v1/admin/contracts',
    tag: 'Contratación',
    listQuery: contracts.contractListQuerySchema,
    listResponse: contracts.contractListResponseSchema,
    itemResponse: contracts.contractResponseSchema,
    createBody: contracts.createContractSchema,
    updateBody: contracts.updateContractSchema,
  }),
  ...adminCrud({
    base: '/api/v1/admin/plans',
    tag: 'Planes',
    listQuery: contracts.planListQuerySchema,
    listResponse: contracts.planListResponseSchema,
    itemResponse: contracts.planResponseSchema,
    createBody: contracts.createPlanSchema,
    updateBody: contracts.updatePlanSchema,
  }),
  ...adminCrud({
    base: '/api/v1/admin/reports',
    tag: 'Informes',
    listQuery: contracts.reportListQuerySchema,
    listResponse: contracts.reportListResponseSchema,
    itemResponse: contracts.reportResponseSchema,
    createBody: contracts.createReportSchema,
    updateBody: contracts.updateReportSchema,
  }),
  ...adminCrud({
    base: '/api/v1/admin/projects',
    tag: 'Proyectos',
    listQuery: contracts.projectListQuerySchema,
    listResponse: contracts.projectListResponseSchema,
    itemResponse: contracts.projectResponseSchema,
    createBody: contracts.createProjectSchema,
    updateBody: contracts.updateProjectSchema,
  }),
  ...adminCrud({
    base: '/api/v1/admin/datasets',
    tag: 'Datos abiertos',
    listQuery: contracts.datasetListQuerySchema,
    listResponse: contracts.datasetListResponseSchema,
    itemResponse: contracts.datasetResponseSchema,
    createBody: contracts.createDatasetSchema,
    updateBody: contracts.updateDatasetSchema,
  }),
]

const operations: OperationSpec[] = [
  {
    method: 'get',
    path: '/api/health',
    tag: 'Salud',
    summary: 'Comprueba la salud de la API.',
    responses: [ok(contracts.healthResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/health/ready',
    tag: 'Salud',
    summary: 'Comprueba la preparación y la base de datos.',
    responses: [ok(contracts.readinessResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/openapi.json',
    tag: 'OpenAPI',
    summary: 'Publica el documento OpenAPI generado desde los contratos.',
    responses: [ok(openApiDocumentResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/docs',
    tag: 'OpenAPI',
    summary: 'Publica la documentación visual de la API.',
    responses: [{ status: 200, contentType: 'text/html', schema: z.string() }],
  },
  {
    method: 'get',
    path: '/api/v1/auth/me',
    tag: 'Autenticación',
    summary: 'Obtiene el contexto de autenticación, roles y permisos.',
    responses: [ok(contracts.authMeResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/security/csrf',
    tag: 'Seguridad',
    summary: 'Emite o reutiliza un token CSRF firmado.',
    responses: [ok(contracts.csrfTokenResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/media/{id}',
    tag: 'Medios',
    summary: 'Sirve un medio público.',
    responses: [file('application/octet-stream')],
  },
  {
    method: 'get',
    path: '/api/v1/media/{id}/thumbnail/{size}',
    tag: 'Medios',
    summary: 'Sirve una miniatura pública de 320, 768 o 1280 px.',
    responses: [file('application/octet-stream')],
  },
  {
    method: 'get',
    path: '/api/v1/admin/media',
    tag: 'Medios',
    summary: 'Lista medios.',
    query: contracts.mediaListQuerySchema,
    responses: [ok(contracts.mediaListResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/media',
    tag: 'Medios',
    summary: 'Carga un archivo y genera metadatos y miniaturas.',
    body: mediaUploadBodySchema,
    bodyContentType: 'multipart/form-data',
    responses: [created(mediaUploadResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/media/{id}',
    tag: 'Medios',
    summary: 'Obtiene un medio.',
    responses: [ok(contracts.mediaResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/media/{id}/download',
    tag: 'Medios',
    summary: 'Descarga el archivo original de un medio.',
    responses: [file('application/octet-stream')],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/media/{id}',
    tag: 'Medios',
    summary: 'Elimina un medio.',
    responses: [noContent()],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/media/{id}/permanent',
    tag: 'Medios',
    summary: 'Elimina definitivamente un medio retirado.',
    responses: [noContent()],
  },
  ...publicCollection({
    base: '/api/v1/pages',
    tag: 'Páginas',
    listQuery: contracts.publicPageListQuerySchema,
    listResponse: contracts.pageListResponseSchema,
    detailResponse: contracts.pageResponseSchema,
  }),
  {
    method: 'get',
    path: '/api/v1/news/rss.xml',
    tag: 'Noticias',
    summary: 'Publica el feed RSS de noticias.',
    responses: [file('application/rss+xml')],
  },
  {
    method: 'get',
    path: '/api/v1/news/categories',
    tag: 'Noticias',
    summary: 'Lista categorías públicas.',
    query: contracts.paginationQuerySchema,
    responses: [ok(contracts.newsCategoryListResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/news/tags',
    tag: 'Noticias',
    summary: 'Lista etiquetas públicas.',
    query: contracts.paginationQuerySchema,
    responses: [ok(contracts.newsTagListResponseSchema)],
  },
  ...publicCollection({
    base: '/api/v1/news',
    tag: 'Noticias',
    listQuery: contracts.publicNewsListQuerySchema,
    listResponse: contracts.newsListResponseSchema,
    detailResponse: contracts.newsResponseSchema,
  }),
  {
    method: 'get',
    path: '/api/v1/admin/news/categories',
    tag: 'Noticias',
    summary: 'Lista categorías administrativas.',
    query: contracts.newsCategoryListQuerySchema,
    responses: [ok(contracts.newsCategoryListResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/news/categories',
    tag: 'Noticias',
    summary: 'Crea una categoría.',
    body: contracts.createNewsCategorySchema,
    responses: [created(contracts.newsCategoryResponseSchema)],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/news/categories/{id}',
    tag: 'Noticias',
    summary: 'Actualiza una categoría.',
    body: contracts.updateNewsCategorySchema,
    responses: [ok(contracts.newsCategoryResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/news/categories/{id}',
    tag: 'Noticias',
    summary: 'Elimina una categoría.',
    responses: [noContent()],
  },
  {
    method: 'get',
    path: '/api/v1/admin/news/tags',
    tag: 'Noticias',
    summary: 'Lista etiquetas administrativas.',
    query: contracts.newsTagListQuerySchema,
    responses: [ok(contracts.newsTagListResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/news/tags',
    tag: 'Noticias',
    summary: 'Crea una etiqueta.',
    body: contracts.createNewsTagSchema,
    responses: [created(contracts.newsTagResponseSchema)],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/news/tags/{id}',
    tag: 'Noticias',
    summary: 'Actualiza una etiqueta.',
    body: contracts.updateNewsTagSchema,
    responses: [ok(contracts.newsTagResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/news/tags/{id}',
    tag: 'Noticias',
    summary: 'Elimina una etiqueta.',
    responses: [noContent()],
  },
  {
    method: 'get',
    path: '/api/v1/menus/{location}',
    tag: 'Menús',
    summary: 'Obtiene el menú público de una ubicación.',
    responses: [ok(contracts.publicMenuResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/menus/{id}/items',
    tag: 'Menús',
    summary: 'Agrega un elemento al menú.',
    body: contracts.createMenuItemSchema,
    responses: [created(contracts.menuItemResponseSchema)],
  },
  {
    method: 'put',
    path: '/api/v1/admin/menus/{id}/items/order',
    tag: 'Menús',
    summary: 'Reordena los elementos del menú.',
    body: contracts.reorderMenuItemsSchema,
    responses: [ok(contracts.menuResponseSchema)],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/menus/{id}/items/{itemId}',
    tag: 'Menús',
    summary: 'Actualiza un elemento del menú.',
    body: contracts.updateMenuItemSchema,
    responses: [ok(contracts.menuItemResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/menus/{id}/items/{itemId}',
    tag: 'Menús',
    summary: 'Elimina un elemento del menú.',
    responses: [noContent()],
  },
  {
    method: 'get',
    path: '/api/v1/settings/public',
    tag: 'Configuración',
    summary: 'Obtiene la configuración pública.',
    responses: [ok(contracts.publicSettingsResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/settings',
    tag: 'Configuración',
    summary: 'Lista la configuración administrativa.',
    responses: [ok(contracts.settingListResponseSchema)],
  },
  {
    method: 'put',
    path: '/api/v1/admin/settings/{key}',
    tag: 'Configuración',
    summary: 'Actualiza una configuración.',
    body: contracts.updateSettingSchema,
    responses: [ok(contracts.settingResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/settings/{key}',
    tag: 'Configuración',
    summary: 'Elimina una configuración.',
    responses: [noContent()],
  },
  ...publicCollection({
    base: '/api/v1/events',
    tag: 'Eventos',
    listQuery: contracts.publicEventListQuerySchema,
    listResponse: contracts.eventListResponseSchema,
    detailResponse: contracts.eventResponseSchema,
  }),
  {
    method: 'get',
    path: '/api/v1/faqs',
    tag: 'FAQ',
    summary: 'Lista preguntas frecuentes publicadas.',
    query: contracts.publicFaqListQuerySchema,
    responses: [ok(contracts.faqListResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/directories',
    tag: 'Directorio institucional',
    summary: 'Lista registros activos del directorio institucional.',
    query: contracts.publicDirectoryEntryListQuerySchema,
    responses: [ok(contracts.directoryEntryListResponseSchema)],
  },
  ...publicCollection({
    base: '/api/v1/galleries',
    tag: 'Galerías',
    listQuery: contracts.publicGalleryListQuerySchema,
    listResponse: contracts.galleryListResponseSchema,
    detailResponse: contracts.galleryResponseSchema,
  }),
  {
    method: 'post',
    path: '/api/v1/admin/galleries/{id}/items',
    tag: 'Galerías',
    summary: 'Agrega un elemento a la galería.',
    body: contracts.createGalleryItemSchema,
    responses: [created(galleryItemResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/galleries/{id}/items',
    tag: 'Galerías',
    summary: 'Elimina un elemento de la galería.',
    body: contracts.deleteGalleryItemSchema,
    responses: [noContent()],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/galleries/{id}/items/{itemId}',
    tag: 'Galerías',
    summary: 'Elimina un elemento por identificador.',
    responses: [noContent()],
  },
  {
    method: 'get',
    path: '/api/v1/transparency',
    tag: 'Transparencia',
    summary: 'Obtiene la landing de Transparencia con conteos e ítems publicados.',
    responses: [ok(contracts.transparencyLandingItemsResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/transparency/{code}',
    tag: 'Transparencia',
    summary: 'Obtiene una sección de Transparencia.',
    responses: [ok(contracts.transparencySectionResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/transparency/sections',
    tag: 'Transparencia',
    summary: 'Lista secciones de Transparencia.',
    responses: [ok(contracts.transparencyLandingResponseSchema)],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/transparency/sections/{id}',
    tag: 'Transparencia',
    summary: 'Actualiza una sección de Transparencia.',
    body: contracts.updateTransparencySectionSchema,
    responses: [ok(contracts.transparencySectionResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/transparency/sections/{id}',
    tag: 'Transparencia',
    summary: 'Elimina la configuración de secciones.',
    responses: [noContent()],
  },
  {
    method: 'post',
    path: '/api/v1/admin/transparency/sections/{sectionId}/subsections',
    tag: 'Transparencia',
    summary: 'Crea una subsección de Transparencia.',
    body: contracts.createTransparencySubsectionSchema,
    responses: [created(contracts.transparencySubsectionResponseSchema)],
  },
  {
    method: 'put',
    path: '/api/v1/admin/transparency/subsections/order',
    tag: 'Transparencia',
    summary: 'Reordena subsecciones de Transparencia.',
    body: contracts.reorderTransparencySubsectionsSchema,
    responses: [noContent()],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/transparency/subsections/{id}',
    tag: 'Transparencia',
    summary: 'Actualiza una subsección de Transparencia.',
    body: contracts.updateTransparencySubsectionSchema,
    responses: [ok(contracts.transparencySubsectionResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/transparency/subsections/{id}',
    tag: 'Transparencia',
    summary: 'Elimina una subsección de Transparencia.',
    responses: [noContent()],
  },
  {
    method: 'get',
    path: '/api/v1/admin/transparency/content',
    tag: 'Transparencia',
    summary: 'Busca contenido activo para asociar a Transparencia.',
    query: contracts.transparencyActiveContentQuerySchema,
    responses: [ok(contracts.transparencyActiveContentResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/transparency/items',
    tag: 'Transparencia',
    summary: 'Lista ítems de Transparencia.',
    query: contracts.transparencyItemListQuerySchema,
    responses: [ok(contracts.transparencyItemsResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/transparency/items',
    tag: 'Transparencia',
    summary: 'Agrega un ítem de Transparencia.',
    body: contracts.createTransparencyItemSchema,
    responses: [created(contracts.transparencyItemResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/transparency/items/{id}',
    tag: 'Transparencia',
    summary: 'Elimina un ítem de Transparencia.',
    responses: [noContent()],
  },
  ...publicCollection({
    base: '/api/v1/norms',
    tag: 'Normatividad',
    listQuery: contracts.publicNormListQuerySchema,
    listResponse: contracts.normListResponseSchema,
    detailResponse: contracts.normResponseSchema,
  }),
  {
    method: 'get',
    path: '/api/v1/norms/{slug}/comments',
    tag: 'Normatividad',
    summary: 'Obtiene comentarios públicos de una norma.',
    responses: [ok(contracts.publicNormCommentsResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/norm-comments',
    tag: 'Normatividad',
    summary: 'Radica un comentario normativo.',
    body: contracts.createPublicNormCommentSchema,
    responses: [created(contracts.publicNormCommentResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/norm-comments',
    tag: 'Normatividad',
    summary: 'Lista comentarios normativos.',
    query: contracts.normCommentListQuerySchema,
    responses: [ok(contracts.normCommentListResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/norm-comments',
    tag: 'Normatividad',
    summary: 'Crea un proyecto normativo.',
    body: contracts.createNormProjectSchema,
    responses: [created(contracts.normCommentResponseSchema)],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/norm-comments/{id}',
    tag: 'Normatividad',
    summary: 'Modera un comentario normativo.',
    body: contracts.moderateNormCommentSchema,
    responses: [ok(contracts.normCommentResponseSchema)],
  },
  ...publicCollection({
    base: '/api/v1/contracts',
    tag: 'Contratación',
    listQuery: contracts.publicContractListQuerySchema,
    listResponse: contracts.contractListResponseSchema,
    detailResponse: contracts.contractResponseSchema,
  }),
  {
    method: 'post',
    path: '/api/v1/admin/contracts/{id}/documents',
    tag: 'Contratación',
    summary: 'Agrega un documento al contrato.',
    body: contracts.createContractDocumentSchema,
    responses: [created(contracts.contractDocumentResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/contracts/{id}/documents',
    tag: 'Contratación',
    summary: 'Elimina un documento del contrato.',
    body: contracts.deleteContractDocumentSchema,
    responses: [noContent()],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/contracts/{id}/documents/{documentId}',
    tag: 'Contratación',
    summary: 'Elimina un documento por identificador.',
    responses: [noContent()],
  },
  ...publicCollection({
    base: '/api/v1/plans',
    tag: 'Planes',
    listQuery: contracts.publicPlanListQuerySchema,
    listResponse: contracts.planListResponseSchema,
    detailResponse: contracts.planResponseSchema,
  }),
  {
    method: 'get',
    path: '/api/v1/budgets',
    tag: 'Presupuestos',
    summary: 'Lista presupuestos públicos.',
    query: contracts.publicBudgetListQuerySchema,
    responses: [ok(contracts.budgetListResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/budgets/{year}',
    tag: 'Presupuestos',
    summary: 'Obtiene el presupuesto de un año.',
    responses: [ok(contracts.budgetResponseSchema)],
  },
  ...adminCrud({
    base: '/api/v1/admin/budgets',
    tag: 'Presupuestos',
    listQuery: contracts.budgetListQuerySchema,
    listResponse: contracts.budgetListResponseSchema,
    itemResponse: contracts.budgetResponseSchema,
    createBody: contracts.createBudgetSchema,
    updateBody: contracts.updateBudgetSchema,
  }),
  {
    method: 'post',
    path: '/api/v1/admin/budgets/{id}/items',
    tag: 'Presupuestos',
    summary: 'Agrega un rubro al presupuesto.',
    body: contracts.createBudgetItemSchema,
    responses: [created(contracts.budgetItemResponseSchema)],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/budgets/{id}/items',
    tag: 'Presupuestos',
    summary: 'Actualiza un rubro por identificador en el cuerpo.',
    body: contracts.updateBudgetItemSchema,
    responses: [ok(contracts.budgetItemResponseSchema)],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/budgets/{id}/items/{itemId}',
    tag: 'Presupuestos',
    summary: 'Actualiza un rubro del presupuesto.',
    body: contracts.updateBudgetItemSchema,
    responses: [ok(contracts.budgetItemResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/budgets/{id}/items',
    tag: 'Presupuestos',
    summary: 'Elimina un rubro por identificador en el cuerpo.',
    body: contracts.deleteBudgetItemSchema,
    responses: [noContent()],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/budgets/{id}/items/{itemId}',
    tag: 'Presupuestos',
    summary: 'Elimina un rubro del presupuesto.',
    responses: [noContent()],
  },
  ...publicCollection({
    base: '/api/v1/reports',
    tag: 'Informes',
    listQuery: contracts.publicReportListQuerySchema,
    listResponse: contracts.reportListResponseSchema,
    detailResponse: contracts.reportResponseSchema,
  }),
  ...publicCollection({
    base: '/api/v1/projects',
    tag: 'Proyectos',
    listQuery: contracts.publicProjectListQuerySchema,
    listResponse: contracts.projectListResponseSchema,
    detailResponse: contracts.projectResponseSchema,
  }),
  ...publicCollection({
    base: '/api/v1/datasets',
    tag: 'Datos abiertos',
    listQuery: contracts.publicDatasetListQuerySchema,
    listResponse: contracts.datasetListResponseSchema,
    detailResponse: contracts.datasetResponseSchema,
  }),
  {
    method: 'post',
    path: '/api/v1/admin/datasets/{id}/resources',
    tag: 'Datos abiertos',
    summary: 'Agrega un recurso al dataset.',
    body: contracts.createDatasetResourceSchema,
    responses: [created(contracts.datasetResourceResponseSchema)],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/datasets/{id}/resources',
    tag: 'Datos abiertos',
    summary: 'Actualiza un recurso por identificador en el cuerpo.',
    body: contracts.updateDatasetResourceSchema,
    responses: [ok(contracts.datasetResourceResponseSchema)],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/datasets/{id}/resources/{resourceId}',
    tag: 'Datos abiertos',
    summary: 'Actualiza un recurso del dataset.',
    body: contracts.updateDatasetResourceSchema,
    responses: [ok(contracts.datasetResourceResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/datasets/{id}/resources',
    tag: 'Datos abiertos',
    summary: 'Elimina un recurso por identificador en el cuerpo.',
    body: contracts.deleteDatasetResourceSchema,
    responses: [noContent()],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/datasets/{id}/resources/{resourceId}',
    tag: 'Datos abiertos',
    summary: 'Elimina un recurso del dataset.',
    responses: [noContent()],
  },
  {
    method: 'get',
    path: '/api/v1/search',
    tag: 'Búsqueda',
    summary: 'Busca contenido público con filtros y facetas.',
    query: contracts.searchQuerySchema,
    responses: [ok(contracts.searchResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/pqrsd',
    tag: 'PQRSD',
    summary: 'Radica una PQRSD con adjuntos opcionales.',
    body: pqrsdMultipartBodySchema,
    bodyContentType: 'multipart/form-data',
    responses: [created(contracts.pqrsdReceiptResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/pqrsd/{radicado}',
    tag: 'PQRSD',
    summary: 'Consulta una PQRSD con radicado y código.',
    query: contracts.pqrsdLookupQuerySchema,
    responses: [ok(contracts.pqrsdPublicResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/pqrsd/{radicado}/attachments/{attachmentId}',
    tag: 'PQRSD',
    summary: 'Descarga un adjunto público de una PQRSD.',
    query: contracts.pqrsdLookupQuerySchema,
    responses: [file('application/octet-stream')],
  },
  {
    method: 'get',
    path: '/api/v1/admin/pqrsd',
    tag: 'PQRSD',
    summary: 'Lista la bandeja de PQRSD.',
    query: contracts.pqrsdAdminListQuerySchema,
    responses: [ok(contracts.pqrsdAdminListResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/pqrsd/{id}',
    tag: 'PQRSD',
    summary: 'Obtiene el detalle de una PQRSD.',
    responses: [ok(contracts.pqrsdAdminDetailResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/pqrsd/{id}/attachments/{attachmentId}',
    tag: 'PQRSD',
    summary: 'Descarga un adjunto administrativo.',
    responses: [file('application/octet-stream')],
  },
  {
    method: 'post',
    path: '/api/v1/admin/pqrsd/{id}/assign',
    tag: 'PQRSD',
    summary: 'Asigna una PQRSD.',
    body: contracts.pqrsdAssignInputSchema,
    responses: [ok(contracts.pqrsdAdminDetailResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/pqrsd/{id}/messages',
    tag: 'PQRSD',
    summary: 'Agrega un mensaje a una PQRSD.',
    body: contracts.pqrsdAdminMessageInputSchema,
    responses: [ok(contracts.pqrsdAdminDetailResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/pqrsd/{id}/status',
    tag: 'PQRSD',
    summary: 'Cambia el estado de una PQRSD.',
    body: contracts.pqrsdStatusChangeInputSchema,
    responses: [ok(contracts.pqrsdAdminDetailResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/pqrsd/{id}/extension',
    tag: 'PQRSD',
    summary: 'Prorroga el plazo de una PQRSD.',
    body: contracts.pqrsdExtensionInputSchema,
    responses: [ok(contracts.pqrsdAdminDetailResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/pqrsd/reports',
    tag: 'PQRSD',
    summary: 'Genera un reporte de PQRSD.',
    query: contracts.pqrsdReportQuerySchema,
    responses: [ok(contracts.pqrsdReportResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/pqrsd/reports/export.csv',
    tag: 'PQRSD',
    summary: 'Exporta PQRSD a CSV.',
    query: contracts.pqrsdAdminExportQuerySchema,
    responses: [file('text/csv')],
  },
  {
    method: 'get',
    path: '/api/v1/admin/users',
    tag: 'Usuarios',
    summary: 'Lista usuarios.',
    query: contracts.userListQuerySchema,
    responses: [ok(contracts.userListResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/users',
    tag: 'Usuarios',
    summary: 'Crea un usuario.',
    body: contracts.createUserSchema,
    responses: [created(contracts.createUserResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/users/{id}',
    tag: 'Usuarios',
    summary: 'Obtiene un usuario.',
    responses: [ok(contracts.userResponseSchema)],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/users/{id}',
    tag: 'Usuarios',
    summary: 'Actualiza un usuario.',
    body: contracts.updateUserSchema,
    responses: [ok(contracts.userResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/users/{id}',
    tag: 'Usuarios',
    summary: 'Elimina lógicamente un usuario (solo administrador).',
    responses: [noContent()],
  },
  {
    method: 'post',
    path: '/api/v1/admin/users/{id}/deactivate',
    tag: 'Usuarios',
    summary: 'Desactiva un usuario.',
    responses: [ok(contracts.userResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/users/{id}/reactivate',
    tag: 'Usuarios',
    summary: 'Reactiva un usuario.',
    responses: [ok(contracts.userResponseSchema)],
  },
  {
    method: 'put',
    path: '/api/v1/admin/users/{id}/roles',
    tag: 'Usuarios',
    summary: 'Asigna roles a un usuario.',
    body: contracts.assignRolesSchema,
    responses: [ok(contracts.userResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/users/{id}/reset-password',
    tag: 'Usuarios',
    summary: 'Solicita el restablecimiento de contraseña.',
    responses: [accepted(resetPasswordResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/roles',
    tag: 'RBAC',
    summary: 'Lista roles.',
    query: contracts.roleListQuerySchema,
    responses: [ok(contracts.roleListResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/roles',
    tag: 'RBAC',
    summary: 'Crea un rol.',
    body: contracts.createRoleSchema,
    responses: [created(contracts.roleResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/roles/{id}',
    tag: 'RBAC',
    summary: 'Obtiene un rol.',
    responses: [ok(contracts.roleResponseSchema)],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/roles/{id}',
    tag: 'RBAC',
    summary: 'Actualiza un rol.',
    body: contracts.updateRoleSchema,
    responses: [ok(contracts.roleResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/roles/{id}',
    tag: 'RBAC',
    summary: 'Elimina un rol.',
    responses: [noContent()],
  },
  {
    method: 'get',
    path: '/api/v1/admin/roles/{id}/permissions',
    tag: 'RBAC',
    summary: 'Lista permisos del rol.',
    responses: [ok(contracts.rolePermissionsResponseSchema)],
  },
  {
    method: 'put',
    path: '/api/v1/admin/roles/{id}/permissions',
    tag: 'RBAC',
    summary: 'Asigna permisos al rol.',
    body: contracts.assignPermissionsSchema,
    responses: [noContent()],
  },
  {
    method: 'get',
    path: '/api/v1/admin/permissions',
    tag: 'RBAC',
    summary: 'Lista permisos.',
    query: contracts.permissionListQuerySchema,
    responses: [ok(contracts.permissionListResponseSchema)],
  },
  {
    method: 'post',
    path: '/api/v1/admin/permissions',
    tag: 'RBAC',
    summary: 'Crea un permiso.',
    body: contracts.createPermissionSchema,
    responses: [created(contracts.permissionResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/permissions/{id}',
    tag: 'RBAC',
    summary: 'Obtiene un permiso.',
    responses: [ok(contracts.permissionResponseSchema)],
  },
  {
    method: 'patch',
    path: '/api/v1/admin/permissions/{id}',
    tag: 'RBAC',
    summary: 'Actualiza un permiso.',
    body: contracts.updatePermissionSchema,
    responses: [ok(contracts.permissionResponseSchema)],
  },
  {
    method: 'delete',
    path: '/api/v1/admin/permissions/{id}',
    tag: 'RBAC',
    summary: 'Elimina un permiso.',
    responses: [noContent()],
  },
  {
    method: 'get',
    path: '/api/v1/admin/audit',
    tag: 'Auditoría',
    summary: 'Lista eventos de auditoría.',
    query: contracts.auditListQuerySchema,
    responses: [ok(contracts.auditListResponseSchema)],
  },
  {
    method: 'get',
    path: '/api/v1/admin/audit/{id}',
    tag: 'Auditoría',
    summary: 'Obtiene un evento de auditoría.',
    responses: [ok(contracts.auditEventResponseSchema)],
  },
  ...standardAdminResources,
  ...betterAuthOperations(),
]

export const openApiOperations = operations

export const paths = (() => {
  const result: ZodOpenApiPathsObject = {}
  for (const spec of operations) {
    const pathItem = (result[spec.path] ??= {})
    const method = spec.method as keyof typeof pathItem
    if (pathItem[method] !== undefined) {
      throw new Error(`Operación OpenAPI duplicada: ${spec.method.toUpperCase()} ${spec.path}`)
    }
    pathItem[method] = toOperation(spec) as never
  }
  return result
})()
