import { z } from 'zod'

export const dateOnlySchema = z.iso.date()

export const httpUrlSchema = z
  .url()
  .refine((value) => /^https?:\/\//i.test(value), 'Usa una URL HTTP o HTTPS.')

export const decimalSchema = z
  .string()
  .trim()
  .regex(/^\d+(?:\.\d{1,2})?$/, 'Usa un valor numérico no negativo con hasta dos decimales.')
