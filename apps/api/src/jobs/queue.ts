import { createHash } from 'node:crypto'
import type { Logger } from 'pino'
import type { PgBoss } from 'pg-boss'
import type { Env } from '../config/env.js'
import { createBoss, startBoss } from './boss.js'
import { QUEUES } from './queues.js'
import type { EmailJobPayload } from './schemas.js'

export type JobQueue = {
  enqueueEmail: (payload: EmailJobPayload) => Promise<void>
  enqueueContentRevalidation: (paths: string[]) => Promise<void>
  close: () => Promise<void>
}

export type CreatePgBossQueueOptions = {
  env: Env
  logger: Logger
}

export function createPgBossQueue({ env, logger }: CreatePgBossQueueOptions): JobQueue {
  let bossPromise: Promise<PgBoss> | null = null

  async function getBoss(): Promise<PgBoss> {
    if (bossPromise === null) {
      bossPromise = (async () => {
        const boss = createBoss(env, logger)
        await startBoss(boss)
        return boss
      })().catch((error: unknown) => {
        bossPromise = null
        throw error
      })
    }

    return bossPromise
  }

  return {
    enqueueEmail: async (payload) => {
      const boss = await getBoss()
      await boss.send(QUEUES.emailSend, payload, { singletonKey: payload.dedupeKey })
    },
    enqueueContentRevalidation: async (paths) => {
      const boss = await getBoss()
      const key = createHash('sha256').update(paths.join('|')).digest('hex')
      await boss.send(QUEUES.contentRevalidate, { paths }, { singletonKey: key })
    },
    close: async () => {
      if (bossPromise === null) return
      const boss = await bossPromise
      await boss.stop({ graceful: true })
      bossPromise = null
    },
  }
}
