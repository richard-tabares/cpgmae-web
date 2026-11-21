import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { Request, Response } from 'express'
import {
  createDocsContentSecurityPolicy,
  DOCS_INIT_SCRIPT,
  renderDocsHtml,
} from './openapi.docs.js'

const require = createRequire(import.meta.url)
const redocBundlePath = require.resolve('redoc/bundles/redoc.standalone.js')
const docsLogo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 132 24" role="img" aria-label="CPGMAE"><rect width="132" height="24" rx="4" fill="#5ee0a0"/><text x="10" y="16" fill="#04150d" font-family="system-ui,sans-serif" font-size="12" font-weight="700">CPGMAE API</text></svg>',
)}`
const redocBundle = readFileSync(redocBundlePath, 'utf8')
  .replaceAll('https://cdn.redoc.ly/redoc/logo-mini-full.svg', docsLogo)
  .replaceAll('https://cdn.redoc.ly/redoc/logo-mini.svg', docsLogo)

export function createOpenApiDocsController() {
  return {
    html: (_request: Request, response: Response): void => {
      const nonce = randomBytes(16).toString('base64')
      response.setHeader('Content-Security-Policy', createDocsContentSecurityPolicy(nonce))
      response.setHeader('Cache-Control', 'no-store')
      response.setHeader('X-Robots-Tag', 'noindex')
      response.status(200).type('html').send(renderDocsHtml(nonce))
    },
    init: (_request: Request, response: Response): void => {
      response.setHeader('Cache-Control', 'public, max-age=3600')
      response.status(200).type('text/javascript; charset=utf-8').send(DOCS_INIT_SCRIPT)
    },
    redoc: (_request: Request, response: Response): void => {
      response.setHeader('Cache-Control', 'public, max-age=3600')
      response.status(200).type('text/javascript; charset=utf-8').send(redocBundle)
    },
  }
}
