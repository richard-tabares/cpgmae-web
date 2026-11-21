import { createDocument } from 'zod-openapi'
import { contracts, paths, schemaComponents, securitySchemes, tags } from './registry.js'

export function createOpenApiDocument() {
  return createDocument({
    openapi: '3.1.0',
    info: {
      title: 'CPGMAE API',
      version: '1.0.0',
      description:
        'API del portal CPGMAE. Los contratos se generan desde los esquemas Zod compartidos y los errores de /api/v1 usan el formato uniforme.',
    },
    servers: [{ url: '/', description: 'Servidor actual.' }],
    tags: [...tags],
    paths,
    components: {
      schemas: schemaComponents,
      securitySchemes,
      responses: {
        ErrorResponse: {
          description: 'Error uniforme de la API.',
          content: {
            'application/json': { schema: contracts.errorResponseSchema },
          },
        },
      },
    },
  })
}

export const openApiDocument = createOpenApiDocument()
