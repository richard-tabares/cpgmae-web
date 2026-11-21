import { z } from 'zod'

const pathSchema = z
  .string()
  .min(1)
  .max(2000)
  .regex(/^\/(?!api(?:\/|$)|bff(?:\/|$)|gestion(?:\/|$))[A-Za-z0-9\-._~/]*$/)

export const revalidateRequestSchema = z
  .object({
    paths: z.array(pathSchema).min(1).max(100),
  })
  .strict()

export type RevalidateRequest = z.infer<typeof revalidateRequestSchema>
