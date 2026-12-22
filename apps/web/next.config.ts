import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { NextConfig } from 'next'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const proxyUrl = (
  process.env.API_PROXY_URL ??
  (process.env.NODE_ENV === 'production' ? undefined : 'http://localhost:3001')
)?.replace(/\/$/, '')

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: 'standalone',
  outputFileTracingRoot: repoRoot,
  transpilePackages: ['@cpgmae/api-client', '@cpgmae/contracts'],
  rewrites() {
    if (proxyUrl === undefined) return []
    return {
      beforeFiles: [
        {
          source: '/api/:path*',
          destination: `${proxyUrl}/api/:path*`,
        },
      ],
    }
  },
}

export default nextConfig
