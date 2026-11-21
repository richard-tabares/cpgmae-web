export const QUEUES = {
  emailSend: 'email.send',
  contentRevalidate: 'content.revalidate',
  pqrsdDueCheck: 'pqrsd.due-check',
  sessionCleanup: 'session.cleanup',
  loginAttemptsCleanup: 'login-attempts.cleanup',
  emailDeliveriesCleanup: 'email-deliveries.cleanup',
} as const

export type QueueName = (typeof QUEUES)[keyof typeof QUEUES]
