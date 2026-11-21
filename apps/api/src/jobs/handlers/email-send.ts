import type { Job } from 'pg-boss'
import type { EmailService } from '../../core/email/email-service.js'
import { emailJobSchema } from '../schemas.js'

export function createEmailSendHandler(emailService: EmailService) {
  return async (jobs: Job<unknown>[]): Promise<void> => {
    for (const job of jobs) {
      const payload = emailJobSchema.parse(job.data)
      await emailService.send(payload)
    }
  }
}
