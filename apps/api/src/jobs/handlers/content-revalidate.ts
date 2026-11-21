import type { Logger } from 'pino'
import type { Job } from 'pg-boss'
import type { Env } from '../../config/env.js'
import { contentRevalidateJobSchema } from '../schemas.js'

export function createContentRevalidateHandler({ env, logger }: { env: Env; logger: Logger }) {
  return async (jobs: Job<unknown>[]): Promise<void> => {
    if (env.REVALIDATE_URL === undefined) {
      logger.info({ count: jobs.length }, 'revalidation_skipped')
      return
    }

    for (const job of jobs) {
      const { paths } = contentRevalidateJobSchema.parse(job.data)
      const response = await fetch(env.REVALIDATE_URL, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(env.REVALIDATE_SECRET === undefined
            ? {}
            : { 'x-revalidate-secret': env.REVALIDATE_SECRET }),
        },
        body: JSON.stringify({ paths }),
        signal: AbortSignal.timeout(5000),
      })

      if (!response.ok) {
        throw new Error(`La revalidación respondió ${response.status}.`)
      }

      logger.info({ paths }, 'revalidation_sent')
    }
  }
}
